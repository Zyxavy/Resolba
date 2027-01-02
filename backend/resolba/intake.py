"""Serialize intake, recovery and private reads under the same versioned report scope."""

import hashlib
import hmac
import json
from dataclasses import dataclass
from datetime import UTC
from secrets import token_urlsafe

from sqlalchemy import Connection, Engine, RowMapping, text

from .protocol import IntakeError, body_hash, validate_report


@dataclass(frozen=True)
class Scope:
    version: int
    digest: bytes
    paused: bool
    existing: RowMapping | None


def check_policy(
    db: Connection, keys: dict[int, bytes], *, lock: bool = False
) -> tuple[int, list[int], bool]:
    db.execute(text("SET LOCAL lock_timeout = '3s'"))
    policy = (
        db.execute(
            text(
                "SELECT active_version, lookup_versions, paused FROM restricted.intake_policy"
                + (" FOR SHARE" if lock else "")
            )
        )
        .mappings()
        .one_or_none()
    )
    if policy is None:
        raise IntakeError(503, "replay_unavailable")

    versions: list[int] = policy["lookup_versions"]
    if policy["active_version"] not in versions or len(set(versions)) != len(versions):
        raise IntakeError(503, "replay_unavailable")
    incomplete = db.scalar(
        text("""
        SELECT EXISTS (
            SELECT 1 FROM restricted.report_access
            WHERE digest_key_version <> ALL(CAST(:versions AS integer[]))
        ) OR EXISTS (
            SELECT 1 FROM restricted.retirement_markers
            WHERE digest_key_version <> ALL(CAST(:versions AS integer[]))
              AND (expires_at IS NULL OR expires_at > statement_timestamp())
        )
    """),
        {"versions": versions},
    )
    if incomplete:
        raise IntakeError(503, "replay_unavailable")
    fingerprints: dict[int, bytes] = {
        row.version: row.fingerprint
        for row in db.execute(text("SELECT version, fingerprint FROM restricted.intake_keys"))
    }
    for version in versions:
        key = keys.get(version)
        if not key or fingerprints.get(version) != hashlib.sha256(key).digest():
            raise IntakeError(503, "replay_unavailable")
    return policy["active_version"], versions, policy["paused"]


def _scope(db: Connection, keys: dict[int, bytes], token: str) -> Scope:
    active, versions, paused = check_policy(db, keys, lock=True)
    digests = {version: hmac.digest(keys[version], token.encode("ascii"), "sha256") for version in versions}

    # A lock collision only serializes unrelated requests. Match the full digest in a fresh snapshot.
    locks = {int.from_bytes(digest[:8], "big", signed=True) for digest in digests.values()}
    for lock in sorted(locks):
        db.execute(text("SELECT pg_advisory_xact_lock(:lock)"), {"lock": lock})

    rows = (
        db.execute(
            text("""
        WITH scope AS (
            SELECT * FROM unnest(CAST(:versions AS integer[]), CAST(:digests AS bytea[]))
                AS identity(digest_key_version, token_digest)
        )
        SELECT r.receipt_id, r.received_at, r.initial_triage_state, r.triage_state,
               i.idempotency_key, i.comparison_version, i.canonical_body_hash,
               a.revoked_at IS NOT NULL OR a.expires_at <= statement_timestamp() AS retired
        FROM scope JOIN restricted.report_access a USING (digest_key_version, token_digest)
        JOIN private.reports r ON r.id = a.report_id
        LEFT JOIN restricted.intake_idempotency i ON i.report_id = a.report_id
        UNION ALL
        SELECT NULL, NULL, NULL, NULL, NULL, NULL, NULL, true
        FROM scope JOIN restricted.retirement_markers m USING (digest_key_version, token_digest)
        WHERE m.expires_at IS NULL OR m.expires_at > statement_timestamp()
    """),
            {"versions": versions, "digests": list(digests.values())},
        )
        .mappings()
        .all()
    )
    if len(rows) > 1:
        raise IntakeError(503, "replay_unavailable")
    existing = rows[0] if rows else None
    if existing is not None:
        if existing["retired"]:
            raise IntakeError(410, "credential_retired")
        if existing["comparison_version"] != 1:
            raise IntakeError(503, "replay_unavailable")
    return Scope(active, digests[active], paused, existing)


def _receipt(row: RowMapping) -> dict[str, object]:
    return {
        "receipt_id": row["receipt_id"],
        "received_at": row["received_at"].astimezone(UTC).isoformat(),
        "triage_state": row["initial_triage_state"],
    }


def submit(
    engine: Engine, keys: dict[int, bytes], token: str, key: str, mode: str, body: object
) -> tuple[int, dict[str, object]]:
    with engine.begin() as db:
        scope = _scope(db, keys, token)
        row = scope.existing
        if row is not None:
            if row["idempotency_key"] != key or row["canonical_body_hash"] != body_hash(body):
                raise IntakeError(409, "operation_conflict")
            return 200, _receipt(row)
        if mode == "recover":
            raise IntakeError(409, "recovery_unresolved")
        if scope.paused:
            raise IntakeError(503, "intake_paused")

        report = validate_report(body)
        reference = report.get("source_reference")
        created = (
            db.execute(
                text("""
            INSERT INTO private.reports
                (receipt_id, category, private_description, observed_at, site_context,
                 claimed_contract_ref, suggested_public_id, submitted_reference)
            VALUES (:receipt, :category, :description, :observed, :site,
                    :contract, :suggestion, CAST(:reference AS jsonb))
            RETURNING id, receipt_id, received_at, initial_triage_state
        """),
                {
                    "receipt": token_urlsafe(16),
                    "category": report["category"],
                    "description": report["description"],
                    "observed": report.get("observed_at"),
                    "site": report.get("site_context"),
                    "contract": report.get("claimed_contract_ref"),
                    "suggestion": report.get("suggested_public_id"),
                    "reference": json.dumps(reference) if reference is not None else None,
                },
            )
            .mappings()
            .one()
        )
        access = {"report": created["id"], "version": scope.version, "digest": scope.digest}
        db.execute(
            text("""
            INSERT INTO restricted.report_access (report_id, digest_key_version, token_digest)
            VALUES (:report, :version, :digest)
        """),
            access,
        )
        db.execute(
            text("""
            INSERT INTO restricted.intake_idempotency
                (report_id, digest_key_version, token_digest, idempotency_key, canonical_body_hash)
            VALUES (:report, :version, :digest, :key, :body_hash)
        """),
            {**access, "key": key, "body_hash": body_hash(body)},
        )
        return 201, _receipt(created)


def status(engine: Engine, keys: dict[int, bytes], token: str, receipt_id: str) -> dict[str, object]:
    with engine.begin() as db:
        try:
            row = _scope(db, keys, token).existing
        except IntakeError:
            raise IntakeError(404, "not_found") from None
        if row is None or row["receipt_id"] != receipt_id:
            raise IntakeError(404, "not_found")
        return {"receipt_id": receipt_id, "triage_state": row["triage_state"], "timeline": []}
