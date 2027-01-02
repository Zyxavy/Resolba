"""Bind local key versions to fingerprints and allow a pause on new intake."""

from alembic import op

revision = "0004_intake"
down_revision = "0003_receipts"


def upgrade() -> None:
    op.execute("SET LOCAL ROLE resolba_owner")
    op.execute("ALTER TABLE restricted.intake_policy ADD COLUMN paused boolean NOT NULL DEFAULT false")
    op.execute("""
        CREATE TABLE restricted.intake_keys (
            version integer PRIMARY KEY CHECK (version > 0),
            fingerprint bytea NOT NULL UNIQUE CHECK (octet_length(fingerprint) = 32)
        )
    """)
    op.execute("GRANT SELECT ON restricted.intake_keys TO resolba_api")
    op.execute("RESET ROLE")


def downgrade() -> None:
    op.execute("SET LOCAL ROLE resolba_owner")
    op.execute("DROP TABLE restricted.intake_keys")
    op.execute("ALTER TABLE restricted.intake_policy DROP COLUMN paused")
    op.execute("RESET ROLE")
