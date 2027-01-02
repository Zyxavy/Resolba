"""Separate runtime roles and preserve source editions and reviewed mappings."""

from alembic import op

revision = "0002_registry"
down_revision = "0001_postgis"


def upgrade() -> None:
    op.execute("CREATE ROLE resolba_owner NOLOGIN")
    op.execute("CREATE ROLE resolba_public LOGIN")
    op.execute("CREATE SCHEMA core AUTHORIZATION resolba_owner")
    op.execute("CREATE SCHEMA private AUTHORIZATION resolba_owner")
    op.execute("CREATE SCHEMA restricted AUTHORIZATION resolba_owner")
    op.execute("CREATE SCHEMA publication AUTHORIZATION resolba_owner")
    op.execute("SET LOCAL ROLE resolba_owner")
    op.execute("GRANT USAGE ON SCHEMA core, private TO resolba_api")
    op.execute("GRANT USAGE ON SCHEMA publication TO resolba_public")
    op.execute("""
        CREATE TABLE core.projects (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            title text NOT NULL CHECK (title ~ '[^[:space:]]')
        )
    """)
    op.execute("""
        CREATE TABLE core.source_records (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            source_system text NOT NULL CHECK (source_system ~ '[^[:space:]]'),
            dataset text NOT NULL CHECK (dataset ~ '[^[:space:]]'),
            source_key text NOT NULL CHECK (source_key ~ '[^[:space:]]'),
            source_version text CHECK (source_version ~ '[^[:space:]]'),
            retrieved_at timestamptz NOT NULL DEFAULT now(),
            UNIQUE NULLS NOT DISTINCT (source_system, dataset, source_key, source_version)
        )
    """)
    op.execute("""
        CREATE TABLE core.external_references (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            source_record_id uuid NOT NULL REFERENCES core.source_records(id),
            project_id uuid NOT NULL REFERENCES core.projects(id),
            reviewed_at timestamptz NOT NULL DEFAULT now(),
            ended_at timestamptz CHECK (ended_at >= reviewed_at)
        )
    """)
    op.execute("""
        CREATE UNIQUE INDEX current_mapping ON core.external_references(source_record_id)
        WHERE ended_at IS NULL
    """)
    op.execute("GRANT SELECT ON core.projects, core.source_records, core.external_references TO resolba_api")
    op.execute("RESET ROLE")


def downgrade() -> None:
    op.execute("DROP TABLE core.external_references, core.source_records, core.projects")
    op.execute("DROP SCHEMA publication, restricted, private, core")
    op.execute("DROP ROLE resolba_public, resolba_owner")
