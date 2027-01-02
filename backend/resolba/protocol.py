"""Anonymous intake wire format and version 1 retry comparison."""

import hashlib
import json
import re
from datetime import datetime
from typing import Any

from fastapi import Request


class IntakeError(Exception):
    def __init__(self, status: int, code: str) -> None:
        super().__init__(code)
        self.status = status
        self.code = code


def _header(request: Request, name: str, pattern: str) -> str:
    values = request.headers.getlist(name)
    if len(values) != 1 or not re.fullmatch(pattern, values[0]):
        raise IntakeError(400, "validation_error")
    return values[0]


def reporter_token(request: Request) -> str:
    try:
        return _header(request, "x-report-token", r"[A-Za-z0-9_-]{43}")
    except IntakeError:
        raise IntakeError(404, "not_found") from None


def intake_headers(request: Request) -> tuple[str, str, str]:
    return (
        _header(request, "x-report-token", r"[A-Za-z0-9_-]{43}"),
        _header(request, "idempotency-key", r"[A-Za-z0-9_-]{16,128}"),
        _header(request, "intake-mode", r"submit|recover"),
    )


def _unique_members(pairs: list[tuple[str, object]]) -> dict[str, object]:
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("Duplicate JSON member")
    return result


def _compact_json(body: object) -> str:
    return json.dumps(body, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False)


def parse_body(raw: bytes) -> object:
    try:
        body: object = json.loads(raw.decode("utf-8"), object_pairs_hook=_unique_members)
        # Also reject nonfinite numbers and unpaired escaped surrogates, including those in keys.
        _compact_json(body).encode("utf-8")
        return body
    except (ValueError, RecursionError):
        raise IntakeError(400, "malformed_json") from None


_ESCAPES = {
    r"\\": r"\\",
    r"\b": r"\u0008",
    r"\t": r"\u0009",
    r"\n": r"\u000a",
    r"\f": r"\u000c",
    r"\r": r"\u000d",
}


def body_hash(body: object) -> bytes:
    # Match escaped backslashes as a unit so literal text such as "\n" stays distinct from a newline.
    canonical = re.sub(r"\\[\\btnfr]", lambda match: _ESCAPES[match[0]], _compact_json(body))
    return hashlib.sha256(canonical.encode("utf-8")).digest()


_REPORT_LIMITS = {"category": 80, "description": 4000, "site_context": 500, "claimed_contract_ref": 100}
_SOURCE_LIMITS = {"dataset": 4, "project": 200, "portal": 100, "source_version": 200}
_TIMESTAMP = re.compile(
    r"[0-9]{4}-[0-9]{2}-[0-9]{2}[Tt][0-9]{2}:[0-9]{2}:[0-9]{2}(?:\.[0-9]+)?"
    r"(?:[Zz]|[+-](?:[01][0-9]|2[0-3]):[0-5][0-9])"
)


def _validate_text(fields: dict[str, Any], limits: dict[str, int]) -> None:
    for name, maximum in limits.items():
        if name not in fields:
            continue
        value = fields[name]
        if not isinstance(value, str) or len(value) > maximum or "\x00" in value:
            raise IntakeError(422, "validation_error")
        if name != "portal" and not value.strip():
            raise IntakeError(422, "validation_error")


def validate_report(body: object) -> dict[str, Any]:
    if not isinstance(body, dict) or body.keys() - _REPORT_LIMITS.keys() - {
        "source_reference",
        "observed_at",
        "suggested_public_id",
    }:
        raise IntakeError(422, "validation_error")
    _validate_text(body, _REPORT_LIMITS)
    if body.get("category") not in ("defect", "location_mismatch") or len(body.get("description", "")) < 5:
        raise IntakeError(422, "validation_error")
    if not body.keys() & {"source_reference", "site_context", "claimed_contract_ref"}:
        raise IntakeError(422, "validation_error")
    if "source_reference" in body:
        ref = body["source_reference"]
        if not isinstance(ref, dict) or ref.keys() - _SOURCE_LIMITS.keys():
            raise IntakeError(422, "validation_error")
        _validate_text(ref, _SOURCE_LIMITS)
        if ref.get("dataset") not in ("dpwh", "fmr", "hfep", "nia") or "project" not in ref:
            raise IntakeError(422, "validation_error")
    if "suggested_public_id" in body:
        suggestion = body["suggested_public_id"]
        if not isinstance(suggestion, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,200}", suggestion):
            raise IntakeError(422, "validation_error")
    report = body.copy()
    if "observed_at" in body:
        observed = body["observed_at"]
        if not isinstance(observed, str) or not _TIMESTAMP.fullmatch(observed):
            raise IntakeError(422, "validation_error")
        try:
            report["observed_at"] = datetime.fromisoformat(observed.replace("z", "Z"))
        except ValueError:
            raise IntakeError(422, "validation_error") from None
    return report
