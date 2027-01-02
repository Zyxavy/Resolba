"""Store anonymous reports and require complete, scoped receipt records at commit."""

from alembic import op

revision = "0003_receipts"
down_revision = "0002_registry"


def upgrade() -> None:
    op.execute("SET LOCAL ROLE resolba_owner")
    op.execute(
        r"""
        CREATE TABLE private.reports (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            receipt_id text COLLATE "C" NOT NULL UNIQUE CHECK (receipt_id ~ '^[A-Za-z0-9_-]{22}$'),
            received_at timestamptz NOT NULL DEFAULT now(),
            initial_triage_state text NOT NULL DEFAULT 'received' CHECK (initial_triage_state = 'received'),
            triage_state text NOT NULL DEFAULT 'received' CHECK (
                triage_state IN ('received','under_review','linked','needs_information','rejected','referred')
            ),
            category varchar(80) NOT NULL CHECK (category ~ '\S'),
            private_description text NOT NULL CHECK (
                length(private_description) BETWEEN 5 AND 4000 AND private_description ~ '\S'
            ),
            observed_at timestamptz,
            site_context varchar(500) CHECK (site_context ~ '\S'),
            claimed_contract_ref varchar(100) CHECK (claimed_contract_ref ~ '\S'),
            suggested_public_id text COLLATE "C" CHECK (suggested_public_id ~ '^[A-Za-z0-9_-]{1,200}$'),
            source_record_id uuid REFERENCES core.source_records(id),
            submitted_reference jsonb,
            CHECK (num_nonnulls(site_context, claimed_contract_ref, submitted_reference) > 0),
            CHECK (submitted_reference IS NULL OR (
                jsonb_typeof(submitted_reference) = 'object'
                AND submitted_reference ?& ARRAY['dataset','project']
                AND submitted_reference - ARRAY['dataset','project','portal','source_version'] = '{}'::jsonb
                AND jsonb_typeof(submitted_reference->'dataset') = 'string'
                AND submitted_reference->>'dataset' IN ('dpwh','fmr','hfep','nia')
                AND jsonb_typeof(submitted_reference->'project') = 'string'
                AND length(submitted_reference->>'project') <= 200
                AND submitted_reference->>'project' ~ '\S'
                AND (NOT submitted_reference ? 'portal' OR (
                    jsonb_typeof(submitted_reference->'portal') = 'string'
                    AND length(submitted_reference->>'portal') <= 100
                ))
                AND (NOT submitted_reference ? 'source_version' OR (
                    jsonb_typeof(submitted_reference->'source_version') = 'string'
                    AND length(submitted_reference->>'source_version') <= 200
                    AND submitted_reference->>'source_version' ~ '\S'
                ))
            ))
        )
        """
    )
    op.execute("CREATE INDEX report_edition ON private.reports(source_record_id)")
    op.execute(
        """
        CREATE TABLE restricted.report_access (
            report_id uuid PRIMARY KEY REFERENCES private.reports(id),
            digest_key_version integer NOT NULL CHECK (digest_key_version > 0),
            token_digest bytea NOT NULL CHECK (octet_length(token_digest) = 32),
            expires_at timestamptz,
            revoked_at timestamptz,
            UNIQUE (digest_key_version, token_digest),
            UNIQUE (report_id, digest_key_version, token_digest)
        )
        """
    )
    op.execute(
        """
        CREATE TABLE restricted.intake_idempotency (
            report_id uuid PRIMARY KEY,
            digest_key_version integer NOT NULL,
            token_digest bytea NOT NULL,
            idempotency_key text COLLATE "C" NOT NULL CHECK (idempotency_key ~ '^[A-Za-z0-9_-]{16,128}$'),
            comparison_version integer NOT NULL DEFAULT 1 CHECK (comparison_version > 0),
            canonical_body_hash bytea NOT NULL CHECK (octet_length(canonical_body_hash) = 32),
            FOREIGN KEY (report_id, digest_key_version, token_digest)
                REFERENCES restricted.report_access(report_id, digest_key_version, token_digest)
        )
        """
    )
    # Intake inserts the report first. At commit the replay must exist and point to its exact access row.
    op.execute(
        """
        ALTER TABLE private.reports ADD CONSTRAINT complete_receipt
            FOREIGN KEY (id) REFERENCES restricted.intake_idempotency(report_id)
            DEFERRABLE INITIALLY DEFERRED
        """
    )
    op.execute(
        """
        CREATE TABLE restricted.retirement_markers (
            digest_key_version integer NOT NULL CHECK (digest_key_version > 0),
            token_digest bytea NOT NULL CHECK (octet_length(token_digest) = 32),
            retired_at timestamptz NOT NULL DEFAULT now(),
            expires_at timestamptz CHECK (expires_at > retired_at),
            PRIMARY KEY (digest_key_version, token_digest)
        )
        """
    )
    op.execute(
        """
        CREATE TABLE restricted.intake_policy (
            singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
            active_version integer NOT NULL CHECK (active_version > 0),
            lookup_versions integer[] NOT NULL CHECK (
                array_ndims(lookup_versions) = 1
                AND array_position(lookup_versions, NULL) IS NULL
                AND 0 < ALL (lookup_versions)
                AND active_version = ANY (lookup_versions)
            )
        )
        """
    )
    op.execute("GRANT USAGE ON SCHEMA restricted TO resolba_api")
    op.execute("GRANT SELECT, INSERT, UPDATE (triage_state) ON private.reports TO resolba_api")
    op.execute(
        "GRANT SELECT, INSERT ON restricted.report_access, restricted.intake_idempotency TO resolba_api"
    )
    op.execute("GRANT SELECT ON restricted.retirement_markers TO resolba_api")
    # PostgreSQL requires UPDATE on a column for SELECT FOR SHARE. Only the constant key is writable.
    op.execute("GRANT SELECT, UPDATE (singleton) ON restricted.intake_policy TO resolba_api")
    op.execute("RESET ROLE")


def downgrade() -> None:
    op.execute("SET LOCAL ROLE resolba_owner")
    op.execute("REVOKE USAGE ON SCHEMA restricted FROM resolba_api")
    op.execute("DROP TABLE restricted.intake_policy, restricted.retirement_markers")
    op.execute("DROP TABLE restricted.intake_idempotency, restricted.report_access, private.reports")
    op.execute("RESET ROLE")
