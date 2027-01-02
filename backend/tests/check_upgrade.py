"""EC062 and EC063. Run once on a fresh disposable Compose project before starting the API."""

from alembic import command
from alembic.config import Config
import pytest
from psycopg.errors import DuplicateTable, LockNotAvailable
from sqlalchemy.exc import ProgrammingError

from tests.storage_helpers import connect


def check_upgrade() -> None:
    config = Config("alembic.ini")
    with connect("postgres") as db:
        if db.execute("SELECT to_regclass('public.alembic_version')").fetchone() != (None,):
            raise RuntimeError("Upgrade rehearsal requires a fresh project")
    command.upgrade(config, "0002_registry")
    with connect("postgres") as db:
        db.execute("""
            WITH site AS (
                INSERT INTO core.projects (title) VALUES ('Fictional footbridge') RETURNING id
            ), source AS (
                INSERT INTO core.source_records (source_system, dataset, source_key)
                VALUES ('fixture', 'dpwh', '00042') RETURNING id
            )
            INSERT INTO core.external_references (source_record_id, project_id)
            SELECT source.id, site.id FROM source, site
        """)
        db.execute("CREATE TABLE restricted.intake_idempotency (collision integer)")

    try:
        command.upgrade(config, "0003_receipts")
    except ProgrammingError as error:
        if not isinstance(error.orig, DuplicateTable):
            raise
    else:
        raise AssertionError("The deliberate replay table collision did not stop the upgrade")

    with connect("postgres") as db:
        assert db.execute("SELECT version_num FROM alembic_version").fetchone() == ("0002_registry",)
        assert db.execute("SELECT to_regclass('private.reports')").fetchone() == (None,)
        db.execute("DROP TABLE restricted.intake_idempotency")
    command.upgrade(config, "0003_receipts")
    with connect() as db:
        assert db.execute("""
            SELECT source_key, source_version, title FROM core.external_references e
            JOIN core.source_records s ON s.id = e.source_record_id
            JOIN core.projects p ON p.id = e.project_id WHERE ended_at IS NULL
        """).fetchall() == [("00042", None, "Fictional footbridge")]
    print("EC062 and EC063 passed: populated upgrade and failed revision rollback")

    with connect("postgres") as admin:
        admin.execute(
            "INSERT INTO restricted.intake_policy (active_version, lookup_versions) VALUES (1, '{1,2}')"
        )
        admin.commit()
        switch = "UPDATE restricted.intake_policy SET active_version = 2"
        with connect() as writer:
            assert writer.execute(
                "SELECT active_version FROM restricted.intake_policy FOR SHARE"
            ).fetchone() == (1,)
            with pytest.raises(LockNotAvailable), admin.transaction():
                admin.execute("SET LOCAL lock_timeout = '250ms'")
                admin.execute(switch)
        admin.execute(switch)
        admin.commit()
        with connect() as writer:
            assert writer.execute(
                "SELECT active_version FROM restricted.intake_policy FOR SHARE"
            ).fetchone() == (2,)
        admin.execute("DELETE FROM restricted.intake_policy")
    print("Policy switch waited for the earlier writer and the next writer read version 2")


if __name__ == "__main__":
    check_upgrade()
