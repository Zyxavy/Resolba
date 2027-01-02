"""C02-C04, C28 and C41 against the running local service and its PostgreSQL database."""

import json
import re
from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from http.client import HTTPConnection
from secrets import token_urlsafe
from threading import Barrier
from time import monotonic, sleep
from typing import Any
from uuid import uuid4

import pytest

from tests.storage_helpers import connect

PATH = "/api/v1/reports"


def request(
    token: str,
    *,
    key: str = "",
    body: bytes = b"",
    mode: str = "submit",
    receipt: str | None = None,
    drop_reply: bool = False,
) -> tuple[int, dict[str, Any]]:
    client = HTTPConnection("127.0.0.1", 8000, timeout=15)
    headers = {"X-Report-Token": token}
    try:
        if receipt is None:
            headers.update({"Content-Type": "application/json", "Idempotency-Key": key, "Intake-Mode": mode})
            client.request("POST", PATH, body, headers)
        else:
            client.request("GET", f"{PATH}/{receipt}", headers=headers)
        with client.getresponse() as response:
            assert response.getheader("Cache-Control") == "no-store"
            if response.status == 429:
                assert 1 <= int(response.getheader("Retry-After") or "0") <= 10
            if drop_reply:
                return response.status, {}
            data = response.read()
            if token.encode() in data:
                pytest.fail("Report secret appeared in HTTP response")
            payload = json.loads(data)
            assert isinstance(payload, dict)
            if response.status >= 400:
                assert set(payload) == {"code", "message", "request_id"}
            return response.status, payload
    finally:
        client.close()


@pytest.fixture
def description() -> Iterator[str]:
    label = f"Loose railing at fictional footbridge {uuid4()}"
    try:
        yield label
    finally:
        with connect("postgres") as db:
            ids = [
                row[0]
                for row in db.execute(
                    "SELECT id FROM private.reports WHERE private_description LIKE %s", (label + "%",)
                )
            ]
            if ids:
                db.execute("DELETE FROM restricted.intake_idempotency WHERE report_id = ANY(%s)", (ids,))
                db.execute("DELETE FROM restricted.report_access WHERE report_id = ANY(%s)", (ids,))
                db.execute("DELETE FROM private.reports WHERE id = ANY(%s)", (ids,))


def report(description: str, *, reordered: bool = False) -> bytes:
    body = {
        "description": description,
        "category": "defect",
        "source_reference": {
            "project": "00042",
            "dataset": "dpwh",
            "portal": "fictional",
            "source_version": "A",
        },
        "observed_at": "2026-12-20T08:00:00+08:00",
    }
    return json.dumps(body, sort_keys=reordered, indent=2 if reordered else None).encode()


def count(description: str) -> int:
    with connect() as db:
        return len(
            db.execute(
                "SELECT id FROM private.reports WHERE private_description LIKE %s", (description + "%",)
            ).fetchall()
        )


def test_lost_receipt_and_private_status(description: str) -> None:
    token, key = token_urlsafe(32), token_urlsafe(16)
    assert request(token, key=key, body=report(description), drop_reply=True)[0] == 201
    with connect() as db:
        rows = db.execute(
            """
            UPDATE private.reports SET triage_state='under_review' WHERE private_description=%s
            RETURNING receipt_id, received_at, submitted_reference
        """,
            (description,),
        ).fetchall()
        assert len(rows) == 1
        reference, received, snapshot = rows[0]
        assert snapshot == json.loads(report(description))["source_reference"]
    code, original = request(token, key=key, body=report(description, reordered=True), mode="recover")
    assert code == 200
    assert set(original) == {"receipt_id", "received_at", "triage_state"}
    assert re.fullmatch("[A-Za-z0-9_-]{22}", original["receipt_id"])
    assert original["receipt_id"] == reference
    assert original["triage_state"] == "received"
    assert datetime.fromisoformat(original["received_at"]) == received
    code, current = request(token, receipt=reference)
    assert code == 200
    assert current["receipt_id"] == reference
    assert current["triage_state"] == "under_review"
    assert isinstance(current["timeline"], list)
    assert request(token_urlsafe(32), receipt=reference)[0] == 404
    assert count(description) == 1


def test_changed_operation_conflicts(description: str) -> None:
    token, key = token_urlsafe(32), token_urlsafe(16)
    body = report(description)
    assert request(token, key=key, body=body)[0] == 201
    for retry_key, retry_body in (
        (token_urlsafe(16), body),
        (key, report(description + " ")),
        (key, body.replace(b'"portal": "fictional", ', b"")),
        (key, body.replace(b'"A"', b'"B"')),
        (key, body.replace(b"08:00:00+08:00", b"00:00:00Z")),
    ):
        code, error = request(token, key=retry_key, body=retry_body, mode="recover")
        assert code == 409 and error["code"] == "operation_conflict"
    assert count(description) == 1


def test_unmatched_recovery_then_independent_residents(description: str) -> None:
    token, key = token_urlsafe(32), token_urlsafe(16)
    body = json.dumps(
        {"category": "defect", "description": description, "site_context": "East bank"}
    ).encode()
    code, error = request(token, key=key, body=body, mode="recover")
    assert code == 409 and error["code"] == "recovery_unresolved"
    assert count(description) == 0
    first, a = request(token, key=key, body=body)
    second, b = request(token_urlsafe(32), key=key, body=body)
    assert first == second == 201
    assert a["receipt_id"] != b["receipt_id"]
    assert count(description) == 2


def test_concurrent_first_sends(description: str) -> None:
    token, key = token_urlsafe(32), token_urlsafe(16)
    ready = Barrier(2, timeout=5)

    def send(reordered: bool) -> tuple[int, dict[str, Any]]:
        ready.wait()
        return request(token, key=key, body=report(description, reordered=reordered))

    with ThreadPoolExecutor(max_workers=2) as pool:
        first, second = pool.map(send, (False, True))
    assert sorted([first[0], second[0]]) == [200, 201]
    assert first[1] == second[1]
    assert count(description) == 1


def test_revoked_credential(description: str) -> None:
    token, key = token_urlsafe(32), token_urlsafe(16)
    body = report(description)
    code, receipt = request(token, key=key, body=body)
    assert code == 201
    with connect("postgres") as db:
        db.execute(
            """
            UPDATE restricted.report_access SET revoked_at=now()
            WHERE report_id IN (SELECT id FROM private.reports WHERE private_description=%s)
        """,
            (description,),
        )
    assert request(token, receipt=receipt["receipt_id"])[0] == 404
    assert request(token, key=key, body=body, mode="recover")[0] == 410
    assert count(description) == 1


def test_invalid_input_never_commits(description: str) -> None:
    body = report(description)
    for invalid, expected in (
        (body.replace(b'"project":', b'"project":"other","project":'), 400),
        (body.replace(b'"A"', b'"\\ud800"'), 400),
        (body.replace(b'"defect"', b'"unknown"'), 422),
        (body.replace(b'"A"', b'" "'), 422),
        (json.dumps({"category": "defect", "description": description}).encode(), 422),
    ):
        assert request(token_urlsafe(32), key=token_urlsafe(16), body=invalid)[0] == expected
    assert count(description) == 0


def test_pause_and_missing_key_history(description: str) -> None:
    token, key, other = token_urlsafe(32), token_urlsafe(16), token_urlsafe(32)
    body = report(description)
    code, original = request(token, key=key, body=body)
    assert code == 201
    with connect("postgres") as db:
        initial = db.execute("SELECT paused, lookup_versions FROM restricted.intake_policy").fetchone()
        assert initial
        try:
            db.execute("UPDATE restricted.intake_policy SET paused=true")
            db.commit()
            code, error = request(other, key=key, body=body)
            assert code == 503 and error["code"] == "intake_paused"
            assert request(token, key=key, body=body, mode="recover") == (200, original)
            db.execute("UPDATE restricted.intake_policy SET paused=false, lookup_versions='{1,2,3}'")
            db.commit()
            for secret, mode in ((other, "submit"), (token, "recover")):
                code, error = request(secret, key=key, body=body, mode=mode)
                assert code == 503 and error["code"] == "replay_unavailable"
            assert request(token, receipt=original["receipt_id"])[0] == 404
            assert count(description) == 1
        finally:
            db.rollback()
            db.execute("UPDATE restricted.intake_policy SET paused=%s, lookup_versions=%s", initial)
    assert request(token, key=key, body=body, mode="recover") == (200, original)
    assert request(other, key=key, body=body)[0] == 201


def wait_for_blocked_session(pid: int) -> int:
    with connect("postgres") as observer:
        observer.autocommit = True
        deadline = monotonic() + 2
        while monotonic() < deadline:
            row = observer.execute(
                """
                SELECT pid FROM pg_stat_activity WHERE datname = current_database()
                AND %s = ANY(pg_blocking_pids(pid))
            """,
                (pid,),
            ).fetchone()
            if row:
                return int(row[0])
            sleep(0.01)
    pytest.fail("Expected a database lock wait during the policy switch")


def test_rotation_and_concurrent_sends(description: str) -> None:
    body, key = report(description), token_urlsafe(16)
    racing = token_urlsafe(32)
    with connect("postgres") as db:
        initial = db.execute("SELECT active_version FROM restricted.intake_policy").fetchone()
        assert initial
        target = 2 if initial[0] == 1 else 1
        try:

            def rotate() -> None:
                with connect("postgres") as operator:
                    operator.execute("UPDATE restricted.intake_policy SET active_version=%s", (target,))

            with ThreadPoolExecutor(max_workers=3) as pool:
                # Hold the first writer after it locks policy. Queue the switch ahead of the retry.
                db.execute("LOCK TABLE private.reports IN ACCESS EXCLUSIVE MODE")
                first = pool.submit(request, racing, key=key, body=body)
                writer = wait_for_blocked_session(db.info.backend_pid)
                switch = pool.submit(rotate)
                wait_for_blocked_session(writer)
                retry = pool.submit(request, racing, key=key, body=body)
                db.commit()
                switch.result()
                code, original = first.result()
                assert code == 201
                assert retry.result() == (200, original)
            assert request(racing, key=key, body=body, mode="recover") == (200, original)
            assert request(token_urlsafe(32), key=key, body=body)[0] == 201
            assert db.execute(
                """
                SELECT digest_key_version FROM restricted.report_access a
                JOIN private.reports r ON r.id=a.report_id WHERE private_description=%s
                ORDER BY digest_key_version
            """,
                (description,),
            ).fetchall() == [(1,), (2,)]
        finally:
            db.rollback()
            db.execute("UPDATE restricted.intake_policy SET active_version=%s", initial)
    assert request(racing, key=key, body=body, mode="recover") == (200, original)


@pytest.mark.parametrize("mode", ["recover", "submit"])
def test_throttle_before_write(description: str, mode: str) -> None:
    token, key, body = token_urlsafe(32), token_urlsafe(16), report(description)
    if mode == "submit":
        body = body.replace(b'"defect"', b'"unknown"')
    for _ in range(26):
        code, error = request(token, key=key, body=body, mode=mode)
        if code == 429:
            break
        assert code == (409 if mode == "recover" else 422)
    else:
        pytest.fail("Expected a bounded retry window")
    assert code == 429 and error["code"] == "intake_throttled"
    assert count(description) == 0
