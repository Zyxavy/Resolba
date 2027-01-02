from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from uuid import UUID, uuid4

import pytest
from psycopg.errors import InsufficientPrivilege, UniqueViolation

from tests.storage_helpers import connect


def test_source_identity() -> None:
    """EC088, EC089, EC092: preserve the raw key, unknown edition and issuing system."""
    with connect("postgres") as db, db.transaction(force_rollback=True):
        system = str(uuid4())
        insert = """
            INSERT INTO core.source_records (source_system, dataset, source_key, source_version)
            VALUES (%s, 'roads', '00042', %s)
        """
        db.execute(insert, (system, None))
        db.execute(insert, (system, "A"))
        db.execute(insert, (system, "B"))
        db.execute(insert, (system + "-other", "A"))
        for edition in (None, "A"):
            with pytest.raises(UniqueViolation), db.transaction():
                db.execute(insert, (system, edition))

        records = db.execute(
            """
            SELECT source_system, source_key, source_version FROM core.source_records
            WHERE source_system IN (%s, %s)
            """,
            (system, system + "-other"),
        ).fetchall()
        assert set(records) == {
            (system, "00042", None),
            (system, "00042", "A"),
            (system, "00042", "B"),
            (system + "-other", "00042", "A"),
        }


def test_api_cannot_change_registry() -> None:
    with connect() as api, pytest.raises(InsufficientPrivilege):
        api.execute("INSERT INTO core.projects (title) VALUES ('Fictional footbridge')")


def test_concurrent_mapping_preserves_history() -> None:
    """EC094: two reviewers compete to replace a retired mapping for the same edition."""
    source = uuid4()
    previous, first, second = uuid4(), uuid4(), uuid4()
    with connect("postgres") as db:
        db.execute(
            """
            INSERT INTO core.source_records (id, source_system, dataset, source_key, source_version)
            VALUES (%s, 'fictional', 'roads', %s, 'A')
            """,
            (source, str(source)),
        )
        for project in (previous, first, second):
            db.execute("INSERT INTO core.projects (id, title) VALUES (%s, 'East footbridge')", (project,))
        db.execute(
            """
            INSERT INTO core.external_references (source_record_id, project_id, ended_at)
            VALUES (%s, %s, now())
            """,
            (source, previous),
        )

    ready = Barrier(2, timeout=10)

    def approve(project: UUID) -> UUID | None:
        try:
            with connect("postgres") as writer:
                writer.execute("SET LOCAL lock_timeout = '5s'")
                ready.wait()
                writer.execute(
                    "INSERT INTO core.external_references (source_record_id, project_id) VALUES (%s, %s)",
                    (source, project),
                )
            return project
        except UniqueViolation as error:
            assert error.diag.constraint_name == "current_mapping"
            return None

    try:
        with ThreadPoolExecutor(max_workers=2) as pool:
            winners = [result for result in pool.map(approve, (first, second)) if result is not None]
        assert len(winners) == 1
        with connect() as api:
            rows = api.execute(
                """
                SELECT project_id, ended_at IS NULL FROM core.external_references
                WHERE source_record_id = %s
                """,
                (source,),
            ).fetchall()
            assert set(rows) == {(previous, False), (winners[0], True)}
    finally:
        with connect("postgres") as db:
            db.execute("DELETE FROM core.external_references WHERE source_record_id = %s", (source,))
            db.execute("DELETE FROM core.source_records WHERE id = %s", (source,))
            db.execute("DELETE FROM core.projects WHERE id IN (%s, %s, %s)", (previous, first, second))
