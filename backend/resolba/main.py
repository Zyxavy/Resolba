from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from hashlib import sha256
from math import ceil
from time import monotonic
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse
from sqlalchemy import create_engine, text
from sqlalchemy.exc import SQLAlchemyError

from .database import service_url
from . import intake
from .local_keys import load_keys
from .protocol import IntakeError, intake_headers, parse_body, reporter_token


class IntakeWindow:
    """A single loopback worker owns this bounded ten-second window."""

    def __init__(self) -> None:
        self.until = 0.0
        self.attempts: dict[bytes, int] = {}

    def wait_seconds(self, token: str) -> int:
        now = monotonic()
        if now >= self.until:
            self.attempts.clear()
            self.until = now + 10
        scope = sha256(token.encode("ascii")).digest()
        count = self.attempts.get(scope, 0)
        if count >= 12 or (not count and len(self.attempts) >= 1024):
            return ceil(self.until - now)
        self.attempts[scope] = count + 1
        return 0


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    engine = create_engine(
        service_url(),
        pool_pre_ping=True,
        hide_parameters=True,
        pool_size=5,
        max_overflow=0,
        pool_timeout=3,
    )
    app.state.engine = engine
    app.state.window = IntakeWindow()
    app.state.keys = load_keys()
    try:
        yield
    finally:
        engine.dispose()


app = FastAPI(lifespan=lifespan, openapi_url=None)

NO_STORE = {"Cache-Control": "no-store"}
MESSAGES = {
    "malformed_json": "Check the request format.",
    "validation_error": "Check the report fields and headers.",
    "not_found": "Report unavailable.",
    "credential_retired": "This access code is no longer active.",
    "operation_conflict": "The original submission differs from this request.",
    "recovery_unresolved": "No receipt found. Check again before filing another report.",
    "intake_paused": "New submissions are paused.",
    "intake_throttled": "Wait before trying again.",
    "replay_unavailable": "Receipt history is unavailable. Check again later.",
}


def failure(status: int, code: str, delay: int = 0) -> JSONResponse:
    headers = NO_STORE.copy()
    if delay:
        headers["Retry-After"] = str(delay)
    return JSONResponse(
        {"code": code, "message": MESSAGES[code], "request_id": uuid4().hex},
        status_code=status,
        headers=headers,
    )


@app.post("/api/v1/reports")
async def submit_report(request: Request) -> JSONResponse:
    state = request.app.state
    try:
        token, key, mode = intake_headers(request)
        if request.headers.get("content-type", "").split(";")[0].strip().lower() != "application/json":
            return failure(400, "validation_error")
        raw = bytearray()
        async for chunk in request.stream():
            if len(raw) + len(chunk) > 65536:
                return failure(400, "validation_error")
            raw.extend(chunk)
        body = parse_body(bytes(raw))
        delay = state.window.wait_seconds(token)
        if delay:
            return failure(429, "intake_throttled", delay)
        status, receipt = await run_in_threadpool(
            intake.submit, state.engine, state.keys, token, key, mode, body
        )
        return JSONResponse(receipt, status_code=status, headers=NO_STORE)
    except IntakeError as error:
        return failure(error.status, error.code)
    except SQLAlchemyError:
        return failure(503, "replay_unavailable")


@app.get("/api/v1/reports/{receipt_id}")
def private_status(receipt_id: str, request: Request) -> JSONResponse:
    state = request.app.state
    try:
        result = intake.status(state.engine, state.keys, reporter_token(request), receipt_id)
        return JSONResponse(result, headers=NO_STORE)
    except (IntakeError, SQLAlchemyError):
        return failure(404, "not_found")


@app.get("/livez")
def live() -> JSONResponse:
    return JSONResponse({"status": "alive"}, headers=NO_STORE)


@app.get("/readyz")
@app.get("/healthz")
def health(request: Request) -> JSONResponse:
    try:
        with request.app.state.engine.connect() as connection:
            connection.execute(text("SET LOCAL statement_timeout = '2s'"))
            connection.scalar(text("SELECT postgis_version()"))
            intake.check_policy(connection, request.app.state.keys)
    except (SQLAlchemyError, IntakeError):
        return JSONResponse({"status": "unavailable"}, status_code=503, headers={"Cache-Control": "no-store"})
    return JSONResponse({"status": "ready"}, headers={"Cache-Control": "no-store"})
