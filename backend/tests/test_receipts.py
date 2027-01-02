from concurrent.futures import ThreadPoolExecutor
from secrets import token_bytes, token_urlsafe
from threading import Barrier
from typing import Any
from uuid import UUID, uuid4

import psycopg
import pytest
from psycopg.errors import (
    CheckViolation,
    DeadlockDetected,
    ForeignKeyViolation,
    InsufficientPrivilege,
    LockNotAvailable,
    UniqueViolation,
)
from psycopg.types.json import Jsonb

from tests.storage_helpers import connect

Connection = psycopg.Connection[tuple[Any, ...]]


def report(db: Connection, identity: UUID, receipt: str) -> None:
    db.execute(
        """
        INSERT INTO private.reports (id, receipt_id, category, private_description, site_context)
        VALUES (%s, %s, 'defect', 'Loose railing', 'Fictional east footbridge')
    """,
        (identity, receipt),
    )


def access(db: Connection, identity: UUID, digest: bytes) -> None:
    db.execute(
        """
        INSERT INTO restricted.report_access (report_id, digest_key_version, token_digest)
        VALUES (%s, 1, %s)
    """,
        (identity, digest),
    )


def replay(db: Connection, identity: UUID, digest: bytes, key: str, body: bytes) -> None:
    db.execute(
        """
        INSERT INTO restricted.intake_idempotency
            (report_id, digest_key_version, token_digest, idempotency_key, canonical_body_hash)
        VALUES (%s, 1, %s, %s, %s)
    """,
        (identity, digest, key, body),
    )


@pytest.mark.parametrize("stage", ["report", "access"])
def test_incomplete_commit_rejected(stage: str) -> None:
    """EC053, EC054. Even a caller that forgets to roll back cannot commit a partial receipt."""
    identity = uuid4()
    with pytest.raises(ForeignKeyViolation), connect() as db:
        report(db, identity, token_urlsafe(16))
        if stage == "access":
            access(db, identity, token_bytes(32))
    with connect() as reader:
        for table in ("private.reports", "restricted.report_access", "restricted.intake_idempotency"):
            column = "id" if table == "private.reports" else "report_id"
            assert (
                reader.execute(f"SELECT 1 FROM {table} WHERE {column} = %s", (identity,)).fetchone() is None
            )


def test_scope_timeout_preserves_winner() -> None:
    identity, digest = uuid4(), token_bytes(32)
    with connect() as winner, winner.transaction(force_rollback=True):
        report(winner, identity, token_urlsafe(16))
        access(winner, identity, digest)
        replay(winner, identity, digest, token_urlsafe(16), token_bytes(32))
        with pytest.raises(LockNotAvailable), connect() as waiter:
            waiter.execute("SET LOCAL lock_timeout = '250ms'")
            other = uuid4()
            report(waiter, other, token_urlsafe(16))
            access(waiter, other, digest)
        assert winner.execute(
            "SELECT report_id FROM restricted.report_access WHERE token_digest=%s", (digest,)
        ).fetchall() == [(identity,)]


def test_disconnect_discards_uncommitted_receipt() -> None:
    identity = uuid4()
    with connect() as db:
        report(db, identity, token_urlsafe(16))
        db.close()
    with connect() as reader:
        assert reader.execute("SELECT 1 FROM private.reports WHERE id=%s", (identity,)).fetchone() is None


@pytest.mark.parametrize("reference", ["a" * 21, "a" * 23, "a" * 21 + "/"])
def test_invalid_receipt(reference: str) -> None:
    with connect() as db, pytest.raises(CheckViolation):
        report(db, uuid4(), reference)


def test_independent_site_reports_and_case_sensitive_references() -> None:
    key, body = token_urlsafe(16), token_bytes(32)
    suffix = token_urlsafe(16)[1:]
    with connect() as db, db.transaction(force_rollback=True):
        for prefix in ("a", "A"):
            identity, digest = uuid4(), token_bytes(32)
            report(db, identity, prefix + suffix)
            access(db, identity, digest)
            replay(db, identity, digest, key, body)
        db.execute("SET CONSTRAINTS ALL IMMEDIATE")
        for prefix in ("a", "A"):
            ref = prefix + suffix
            assert db.execute(
                "SELECT receipt_id, submitted_reference FROM private.reports WHERE receipt_id=%s", (ref,)
            ).fetchall() == [(ref, None)]


def test_replay_must_match_access() -> None:
    with connect() as db, db.transaction(force_rollback=True):
        a, b = uuid4(), uuid4()
        first, second = token_bytes(32), token_bytes(32)
        for identity, digest in ((a, first), (b, second)):
            report(db, identity, token_urlsafe(16))
            access(db, identity, digest)
        with pytest.raises(ForeignKeyViolation), db.transaction():
            replay(db, a, second, token_urlsafe(16), token_bytes(32))


@pytest.mark.parametrize("edition", [None, "A"])
def test_frozen_reference_and_receipt(edition: str | None) -> None:
    identity, digest = uuid4(), token_bytes(32)
    reference = {"dataset": "dpwh", "project": "00042"}
    if edition:
        reference["source_version"] = edition
    with connect() as db, db.transaction(force_rollback=True):
        original = db.execute(
            """
            INSERT INTO private.reports (id, receipt_id, category, private_description, submitted_reference)
            VALUES (%s, %s, 'defect', 'Loose railing', %s)
            RETURNING receipt_id, received_at, triage_state
        """,
            (identity, token_urlsafe(16), Jsonb(reference)),
        ).fetchone()
        access(db, identity, digest)
        replay(db, identity, digest, token_urlsafe(16), token_bytes(32))
        db.execute("SET CONSTRAINTS ALL IMMEDIATE")
        db.execute("UPDATE private.reports SET triage_state='under_review' WHERE id=%s", (identity,))
        with pytest.raises(InsufficientPrivilege), db.transaction():
            db.execute(
                "UPDATE private.reports SET submitted_reference=%s WHERE id=%s",
                (Jsonb({**reference, "source_version": "B"}), identity),
            )
        row = db.execute(
            """
            SELECT receipt_id, received_at, initial_triage_state, submitted_reference, triage_state
            FROM private.reports WHERE id=%s
        """,
            (identity,),
        ).fetchone()
        assert row and row[:3] == original and row[3:] == (reference, "under_review")


@pytest.mark.parametrize("key", ["k" * 15, "k" * 129, "k" * 16 + "/"])
def test_invalid_operation_key(key: str) -> None:
    identity, digest = uuid4(), token_bytes(32)
    with pytest.raises(CheckViolation), connect() as db:
        report(db, identity, token_urlsafe(16))
        access(db, identity, digest)
        replay(db, identity, digest, key, token_bytes(32))


@pytest.mark.parametrize(
    "query",
    [
        "SELECT * FROM private.reports",
        "SELECT * FROM restricted.report_access",
        "SELECT * FROM restricted.intake_idempotency",
    ],
)
def test_public_reader_cannot_read_intake(query: str) -> None:
    with connect("resolba_public") as db, pytest.raises(InsufficientPrivilege):
        db.execute(query)


def delete_reports(db: Connection, ids: list[UUID]) -> None:
    db.execute("DELETE FROM restricted.intake_idempotency WHERE report_id = ANY(%s)", (ids,))
    db.execute("DELETE FROM restricted.report_access WHERE report_id = ANY(%s)", (ids,))
    db.execute("DELETE FROM private.reports WHERE id = ANY(%s)", (ids,))


def test_reconnect_after_commit_and_retire() -> None:
    """EC056. Recover the original response from a separate session after triage advances."""
    identity, digest, key = uuid4(), token_bytes(32), token_urlsafe(16)
    try:
        with connect() as db:
            report(db, identity, token_urlsafe(16))
            access(db, identity, digest)
            replay(db, identity, digest, key, token_bytes(32))
            original = db.execute(
                "SELECT receipt_id, received_at, triage_state FROM private.reports WHERE id=%s",
                (identity,),
            ).fetchone()
            assert original
        with connect() as reviewer:
            reviewer.execute("UPDATE private.reports SET triage_state='linked' WHERE id=%s", (identity,))
        with connect() as reader:
            rows = reader.execute(
                """
                SELECT receipt_id, received_at, initial_triage_state
                FROM private.reports r JOIN restricted.intake_idempotency i ON r.id=i.report_id
                WHERE digest_key_version=1 AND token_digest=%s AND idempotency_key=%s
            """,
                (digest, key),
            ).fetchall()
            assert rows == [original]
        with connect("postgres") as admin:
            admin.execute(
                "INSERT INTO restricted.retirement_markers (digest_key_version, token_digest) VALUES (1,%s)",
                (digest,),
            )
            delete_reports(admin, [identity])
        with connect() as reader:
            assert reader.execute(
                "SELECT 1 FROM restricted.retirement_markers WHERE digest_key_version=1 AND token_digest=%s",
                (digest,),
            ).fetchone() == (1,)
    finally:
        with connect("postgres") as admin:
            admin.execute(
                "DELETE FROM restricted.retirement_markers WHERE digest_key_version=1 AND token_digest=%s",
                (digest,),
            )
            delete_reports(admin, [identity])


@pytest.mark.parametrize("change", ["none", "key", "body", "deadlock"])
def test_scoped_race(change: str) -> None:
    """EC049 through EC051. Observe the committed identity on both connections."""
    digest, key, body = token_bytes(32), token_urlsafe(16), token_bytes(32)
    ready = Barrier(2, timeout=5)
    ids = (uuid4(), uuid4())
    locks = (int.from_bytes(token_bytes(8), signed=True), int.from_bytes(token_bytes(8), signed=True))

    def attempt(i: int) -> tuple[bool, str, bool]:
        operation = token_urlsafe(16) if i and change == "key" else key
        content = token_bytes(32) if i and change == "body" else body
        with connect() as db:
            try:
                with db.transaction():
                    report(db, ids[i], token_urlsafe(16))
                    if change == "deadlock":
                        db.execute("SELECT pg_advisory_xact_lock(%s)", (locks[i],))
                    ready.wait()
                    if change == "deadlock":
                        db.execute("SELECT pg_advisory_xact_lock(%s)", (locks[1 - i],))
                    access(db, ids[i], digest)
                    replay(db, ids[i], digest, operation, content)
                won = True
            except UniqueViolation:
                assert change != "deadlock"
                won = False
            except DeadlockDetected:
                assert change == "deadlock"
                db.execute("SELECT pg_advisory_xact_lock(%s)", (locks[1 - i],))
                won = False
            row = db.execute(
                """
                SELECT r.receipt_id, i.idempotency_key, i.canonical_body_hash
                FROM restricted.intake_idempotency i JOIN private.reports r ON r.id=i.report_id
                WHERE i.digest_key_version=1 AND i.token_digest=%s
            """,
                (digest,),
            ).fetchone()
            assert row is not None
            return won, row[0], row[1:] == (operation, content)

    try:
        with ThreadPoolExecutor(max_workers=2) as pool:
            outcomes = list(pool.map(attempt, (0, 1)))
        assert sum(r[0] for r in outcomes) == 1
        assert outcomes[0][1] == outcomes[1][1]
        assert all(matches == (won or change in ("none", "deadlock")) for won, _, matches in outcomes)
        with connect() as db:
            assert db.execute("SELECT count(*) FROM private.reports WHERE id IN (%s,%s)", ids).fetchone() == (
                1,
            )
    finally:
        with connect("postgres") as db:
            delete_reports(db, list(ids))
