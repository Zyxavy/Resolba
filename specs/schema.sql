-- Proposed Resolba baseline. Apply once to an empty disposable database.
BEGIN;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE SCHEMA core;
CREATE SCHEMA private;
CREATE SCHEMA restricted;
CREATE SCHEMA publication;
REVOKE ALL ON SCHEMA core, private, restricted, publication FROM PUBLIC;

CREATE TYPE core.triage AS ENUM ('received','under_review','linked','needs_information','rejected','referred');
CREATE TYPE core.processing AS ENUM ('triage','ready_to_route','routed','acknowledged','in_progress','agency_closed');
CREATE TYPE core.disposition AS ENUM ('fixed','no_defect_found','not_in_scope','referred_external','duplicate','insufficient_information','other');
CREATE TYPE core.verification AS ENUM ('pending','confirmed','disputed','inconclusive','not_available','not_applicable');
CREATE TYPE core.representation AS ENUM ('client_processed','original');
CREATE TYPE core.mapping AS ENUM ('pending','approved','rejected');

CREATE FUNCTION core.valid_extent(feature geometry) RETURNS boolean
LANGUAGE sql IMMUTABLE STRICT AS $$
    SELECT NOT ST_IsEmpty(feature) AND ST_IsValid(feature)
       AND ST_XMin(feature) >= -180 AND ST_XMax(feature) <= 180
       AND ST_YMin(feature) >= -90 AND ST_YMax(feature) <= 90
$$;

-- Office or partner directory
CREATE TABLE core.organizations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    type text NOT NULL,
    authoritative_office_code text
);

-- Human or service identities without login secrets
CREATE TABLE core.actors (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    kind text NOT NULL CHECK (kind IN ('staff','service')),
    subject_ref text NOT NULL UNIQUE
);

-- Time-limited staff grants checked on every request
CREATE TABLE core.memberships (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES core.actors(id),
    org_id uuid NOT NULL REFERENCES core.organizations(id),
    role text NOT NULL,
    active boolean NOT NULL DEFAULT false,
    granted_by uuid NOT NULL REFERENCES core.actors(id),
    expires_at timestamptz,
    CHECK (user_id <> granted_by)
);

-- Approved policy snapshots referenced by historical actions
CREATE TABLE core.policy_versions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    category text NOT NULL,
    configuration jsonb NOT NULL CHECK (jsonb_typeof(configuration) = 'object'),
    approved_by uuid NOT NULL REFERENCES core.actors(id),
    effective_at timestamptz NOT NULL,
    expires_at timestamptz,
    CHECK (expires_at > effective_at)
);

-- Reviewed physical asset or grouping
CREATE TABLE core.projects (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title text NOT NULL,
    asset_type text NOT NULL,
    lifecycle_stage text NOT NULL,
    source_updated_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Sanitized upstream editions, including unmatched proposals
CREATE TABLE core.source_records (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    source_system text NOT NULL,
    dataset text NOT NULL,
    source_key text NOT NULL,
    source_version text NOT NULL,
    fiscal_year integer,
    stage text NOT NULL,
    retrieved_at timestamptz NOT NULL,
    content_hash bytea NOT NULL,
    source_url text NOT NULL,
    snapshot jsonb NOT NULL,
    UNIQUE (source_system, dataset, source_key, source_version)
);

-- Award records with unresolved identifier collisions retained
CREATE TABLE core.contracts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id uuid REFERENCES core.projects(id),
    issuing_org_id uuid NOT NULL REFERENCES core.organizations(id),
    contract_id_raw text NOT NULL,
    contract_id_normalized text,
    source_record_id uuid NOT NULL REFERENCES core.source_records(id),
    stage text NOT NULL,
    UNIQUE (issuing_org_id, contract_id_normalized)
);

-- Reviewed mapping history for each edition
CREATE TABLE core.external_references (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    source_record_id uuid NOT NULL REFERENCES core.source_records(id),
    project_id uuid REFERENCES core.projects(id),
    contract_id uuid REFERENCES core.contracts(id),
    mapping_state core.mapping NOT NULL,
    method text NOT NULL,
    reviewer_id uuid REFERENCES core.actors(id),
    reviewed_at timestamptz,
    confidence_note text,
    ended_at timestamptz,
    CHECK (mapping_state <> 'approved' OR (num_nonnulls(project_id, contract_id) = 1 AND reviewer_id IS NOT NULL AND reviewed_at IS NOT NULL))
);
CREATE UNIQUE INDEX current_mapping ON core.external_references(source_record_id) WHERE mapping_state = 'approved' AND ended_at IS NULL;

-- Asset extent by edition, separate from private observations
CREATE TABLE core.project_geometry (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id uuid NOT NULL REFERENCES core.projects(id),
    source_record_id uuid NOT NULL REFERENCES core.source_records(id),
    geometry geometry(Geometry,4326) NOT NULL,
    crs text NOT NULL DEFAULT 'EPSG:4326' CHECK (crs = 'EPSG:4326'),
    geometry_type text GENERATED ALWAYS AS (GeometryType(geometry)) STORED NOT NULL,
    coverage_note text,
    effective_at timestamptz NOT NULL,
    CHECK (core.valid_extent(geometry))
);
CREATE INDEX asset_extent ON core.project_geometry USING gist(geometry);

-- Original submissions with mutable review status
CREATE TABLE private.reports (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    receipt_id text NOT NULL UNIQUE CHECK (length(receipt_id) BETWEEN 1 AND 100),
    source_channel text NOT NULL,
    source_event_id text,
    source_record_id uuid REFERENCES core.source_records(id),
    submitted_reference jsonb,
    site_context varchar(500) CHECK (length(site_context) > 0),
    claimed_contract_ref varchar(100) CHECK (length(claimed_contract_ref) > 0),
    category varchar(80) NOT NULL CHECK (length(category) > 0),
    private_description text NOT NULL CHECK (length(private_description) BETWEEN 5 AND 4000),
    observed_at timestamptz,
    received_at timestamptz NOT NULL DEFAULT now(),
    triage_state core.triage NOT NULL DEFAULT 'received',
    private_location geometry(Point,4326) CHECK (core.valid_extent(private_location)),
    publication_state text NOT NULL DEFAULT 'private',
    UNIQUE (source_channel, source_event_id),
    CHECK (num_nonnulls(submitted_reference, site_context, claimed_contract_ref) > 0),
    CHECK (submitted_reference IS NULL OR (
    jsonb_typeof(submitted_reference) = 'object'
    AND submitted_reference ?& ARRAY['dataset','project']
    AND submitted_reference - ARRAY['dataset','project','portal'] = '{}'::jsonb
    AND submitted_reference->>'dataset' IN ('dpwh','fmr','hfep','nia')
    AND jsonb_typeof(submitted_reference->'dataset') = 'string'
    AND jsonb_typeof(submitted_reference->'project') = 'string'
    AND length(submitted_reference->>'project') BETWEEN 1 AND 200
    AND (NOT submitted_reference ? 'portal' OR
         (jsonb_typeof(submitted_reference->'portal') = 'string' AND length(submitted_reference->>'portal') <= 100))
))
);
CREATE INDEX report_edition ON private.reports(source_record_id);

-- Optional contact kept apart from tracking credentials
CREATE TABLE restricted.contacts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    encrypted_contact bytea NOT NULL,
    verified_at timestamptz,
    purpose text NOT NULL,
    retention_until timestamptz NOT NULL
);

-- One scoped credential per report
CREATE TABLE restricted.report_access (
    report_id uuid PRIMARY KEY REFERENCES private.reports(id),
    token_digest bytea NOT NULL UNIQUE CHECK (octet_length(token_digest) > 0),
    expires_at timestamptz,
    revoked_at timestamptz,
    optional_contact_id uuid REFERENCES restricted.contacts(id),
    UNIQUE (report_id, token_digest)
);

-- Immutable replay identity for anonymous intake
CREATE TABLE restricted.intake_idempotency (
    token_digest bytea PRIMARY KEY,
    report_id uuid NOT NULL UNIQUE REFERENCES private.reports(id),
    idempotency_key varchar(128) NOT NULL CHECK (length(idempotency_key) >= 16),
    comparison_version integer NOT NULL DEFAULT 1 CHECK (comparison_version > 0),
    canonical_body_hash bytea NOT NULL CHECK (octet_length(canonical_body_hash) > 0),
    initial_triage_state core.triage NOT NULL DEFAULT 'received',
    created_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (report_id, token_digest) REFERENCES restricted.report_access(report_id, token_digest)
);

-- One actionable issue with an independent public identifier
CREATE TABLE core.cases (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    public_id text NOT NULL UNIQUE,
    canonical_case_id uuid REFERENCES core.cases(id),
    category text NOT NULL,
    processing_state core.processing NOT NULL DEFAULT 'triage',
    current_cycle_id uuid,
    version integer NOT NULL DEFAULT 1 CHECK (version > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (canonical_case_id <> id)
);
CREATE INDEX cases_by_state ON core.cases(processing_state, updated_at);

-- Reviewed grouping history
CREATE TABLE private.report_case_links (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id uuid NOT NULL REFERENCES private.reports(id),
    case_id uuid NOT NULL REFERENCES core.cases(id),
    linked_at timestamptz NOT NULL DEFAULT now(),
    ended_at timestamptz,
    actor_id uuid NOT NULL REFERENCES core.actors(id),
    reason text NOT NULL,
    CHECK (ended_at >= linked_at)
);
CREATE UNIQUE INDEX one_live_link ON private.report_case_links(report_id) WHERE ended_at IS NULL;
CREATE INDEX linked_reports ON private.report_case_links(case_id);

-- Case associations to source editions and reviewed targets
CREATE TABLE core.case_references (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id uuid NOT NULL REFERENCES core.cases(id),
    source_record_id uuid NOT NULL REFERENCES core.source_records(id),
    project_id uuid REFERENCES core.projects(id),
    contract_id uuid REFERENCES core.contracts(id),
    mapping_state core.mapping NOT NULL
);

-- Accountable office history
CREATE TABLE core.assignments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id uuid NOT NULL REFERENCES core.cases(id),
    organization_id uuid NOT NULL REFERENCES core.organizations(id),
    assignee_id uuid REFERENCES core.actors(id),
    start_at timestamptz NOT NULL DEFAULT now(),
    end_at timestamptz,
    routing_policy_id uuid NOT NULL REFERENCES core.policy_versions(id),
    CHECK (end_at >= start_at)
);
CREATE UNIQUE INDEX one_office ON core.assignments(case_id) WHERE end_at IS NULL;
CREATE INDEX office_queue ON core.assignments(organization_id, case_id) WHERE end_at IS NULL;

-- Distinct decisions across reopenings
CREATE TABLE core.resolution_cycles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id uuid NOT NULL REFERENCES core.cases(id),
    cycle_no integer NOT NULL CHECK (cycle_no > 0),
    disposition core.disposition,
    agency_response_at timestamptz,
    verification_state core.verification NOT NULL DEFAULT 'not_applicable',
    closed_at timestamptz,
    UNIQUE (case_id, cycle_no),
    UNIQUE (case_id, id),
    CHECK ((disposition IS NULL) = (agency_response_at IS NULL)),
    CHECK ((disposition IS NOT DISTINCT FROM 'fixed') = (verification_state <> 'not_applicable'))
);
CREATE UNIQUE INDEX one_open_cycle ON core.resolution_cycles(case_id) WHERE closed_at IS NULL;
ALTER TABLE core.cases ADD FOREIGN KEY (id, current_cycle_id) REFERENCES core.resolution_cycles(case_id, id);

-- Removable sensitive detail kept outside audit history
CREATE TABLE restricted.event_details (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    detail text NOT NULL
);

-- Append-only workflow metadata
CREATE TABLE core.case_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id uuid NOT NULL REFERENCES core.cases(id),
    sequence integer NOT NULL CHECK (sequence > 0),
    type text NOT NULL,
    actor_id uuid NOT NULL REFERENCES core.actors(id),
    actor_org_id uuid NOT NULL REFERENCES core.organizations(id),
    source text NOT NULL,
    recorded_at timestamptz NOT NULL DEFAULT now(),
    occurred_at timestamptz,
    previous_state core.processing,
    next_state core.processing NOT NULL,
    reason_code text NOT NULL,
    restricted_detail_ref uuid,
    UNIQUE (case_id, sequence)
);

-- Private files with separately reviewed derivatives
CREATE TABLE restricted.evidence (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id uuid REFERENCES private.reports(id),
    case_id uuid REFERENCES core.cases(id),
    kind text NOT NULL,
    original_object_key text NOT NULL UNIQUE,
    sha256 bytea NOT NULL CHECK (octet_length(sha256) = 32),
    mime text NOT NULL CHECK (mime IN ('image/jpeg','image/png')),
    bytes bigint NOT NULL CHECK (bytes BETWEEN 1 AND 10000000),
    source_type text NOT NULL,
    representation core.representation NOT NULL,
    transformation text,
    capture_at timestamptz,
    received_at timestamptz NOT NULL DEFAULT now(),
    review_state text NOT NULL DEFAULT 'quarantined',
    retention_until timestamptz NOT NULL,
    derivative_key text,
    CHECK (num_nonnulls(report_id, case_id) > 0),
    CHECK (derivative_key <> original_object_key),
    CHECK (representation <> 'client_processed' OR transformation IS NOT NULL),
    UNIQUE (report_id, id)
);

-- Independent file retries under a report
CREATE TABLE restricted.evidence_uploads (
    report_id uuid NOT NULL REFERENCES private.reports(id),
    client_evidence_id uuid NOT NULL,
    expected_byte_count bigint NOT NULL CHECK (expected_byte_count BETWEEN 1 AND 10000000),
    received_hash bytea CHECK (octet_length(received_hash) = 32),
    representation core.representation NOT NULL,
    state text NOT NULL,
    expires_at timestamptz NOT NULL,
    evidence_id uuid,
    PRIMARY KEY (report_id, client_evidence_id),
    FOREIGN KEY (report_id, evidence_id) REFERENCES restricted.evidence(report_id, id)
);

-- Independent reviewer decisions
CREATE TABLE private.verification_assessments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    cycle_id uuid NOT NULL REFERENCES core.resolution_cycles(id),
    reviewer_id uuid NOT NULL REFERENCES core.actors(id),
    outcome core.verification NOT NULL CHECK (outcome IN ('confirmed','disputed','inconclusive','not_available')),
    rationale text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Supporting files for each assessment
CREATE TABLE restricted.assessment_evidence (
    assessment_id uuid NOT NULL REFERENCES private.verification_assessments(id),
    evidence_id uuid NOT NULL REFERENCES restricted.evidence(id),
    PRIMARY KEY (assessment_id, evidence_id)
);

-- Observed point with uncertainty
CREATE TABLE private.location_observations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id uuid REFERENCES core.projects(id),
    case_id uuid REFERENCES core.cases(id),
    source_record_id uuid REFERENCES core.source_records(id),
    evidence_id uuid REFERENCES restricted.evidence(id),
    point geometry(Point,4326) NOT NULL CHECK (core.valid_extent(point)),
    horizontal_accuracy_m numeric CHECK (horizontal_accuracy_m > 0 AND horizontal_accuracy_m < 'Infinity'::numeric),
    capture_at timestamptz,
    observer_scope text NOT NULL,
    source_type text NOT NULL,
    review_state text NOT NULL,
    CHECK (num_nonnulls(project_id,case_id,source_record_id,evidence_id) > 0)
);
CREATE INDEX observed_point ON private.location_observations USING gist(point);

-- Review candidates with one typed subject
CREATE TABLE private.flags (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id uuid REFERENCES private.reports(id),
    case_id uuid REFERENCES core.cases(id),
    evidence_id uuid REFERENCES restricted.evidence(id),
    source_record_id uuid REFERENCES core.source_records(id),
    rule_version text NOT NULL,
    reason_code text NOT NULL,
    confidence_note text,
    review_state text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    reviewer_id uuid REFERENCES core.actors(id),
    CHECK (num_nonnulls(report_id,case_id,evidence_id,source_record_id) = 1)
);

-- Authorized referrals and reconciliation
CREATE TABLE private.deliveries (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id uuid NOT NULL REFERENCES core.cases(id),
    adapter text NOT NULL,
    dedupe_key text NOT NULL,
    recipient_org_id uuid NOT NULL REFERENCES core.organizations(id),
    routing_policy_id uuid NOT NULL REFERENCES core.policy_versions(id),
    approved_by uuid NOT NULL REFERENCES core.actors(id),
    external_case_id text,
    state text NOT NULL DEFAULT 'queued' CHECK (state IN ('queued','sending','sent','delivered','failed','manual_review')),
    attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
    next_attempt_at timestamptz,
    receipt_ref text,
    last_error_code text,
    UNIQUE (adapter, dedupe_key),
    CHECK (state <> 'delivered' OR nullif(btrim(receipt_ref),'') IS NOT NULL)
);
CREATE INDEX partner_ticket ON private.deliveries(adapter, external_case_id);
CREATE INDEX delivery_due ON private.deliveries(next_attempt_at) WHERE state IN ('queued','failed');

-- Individual dispatch history
CREATE TABLE private.delivery_attempts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    delivery_id uuid NOT NULL REFERENCES private.deliveries(id),
    attempt_no integer NOT NULL CHECK (attempt_no > 0),
    started_at timestamptz NOT NULL DEFAULT now(),
    result_code text,
    receipt_ref text,
    UNIQUE (delivery_id, attempt_no)
);

-- Inbound deduplication and attribution
CREATE TABLE private.partner_events (
    adapter text NOT NULL,
    external_event_id text NOT NULL,
    delivery_id uuid NOT NULL REFERENCES private.deliveries(id),
    received_at timestamptz NOT NULL DEFAULT now(),
    case_event_id uuid REFERENCES core.case_events(id),
    PRIMARY KEY (adapter, external_event_id)
);

-- Transactional work queue with renewable leases
CREATE TABLE core.outbox (
    event_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    type text NOT NULL,
    aggregate_id uuid NOT NULL,
    payload_ref uuid NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    lease_until timestamptz,
    processed_at timestamptz,
    attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0)
);
CREATE INDEX pending_jobs ON core.outbox(created_at) WHERE processed_at IS NULL;

-- Decisions and appeals on a single subject
CREATE TABLE private.moderation_actions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id uuid REFERENCES core.cases(id),
    report_id uuid REFERENCES private.reports(id),
    evidence_id uuid REFERENCES restricted.evidence(id),
    reason_code text NOT NULL,
    reviewer_id uuid NOT NULL REFERENCES core.actors(id),
    decided_at timestamptz NOT NULL DEFAULT now(),
    safe_public_reason text,
    restricted_detail_ref uuid REFERENCES restricted.event_details(id),
    CHECK (num_nonnulls(case_id,report_id,evidence_id) = 1)
);

-- Optional consent for notifications
CREATE TABLE restricted.subscriptions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id uuid NOT NULL REFERENCES core.cases(id),
    contact_id uuid NOT NULL REFERENCES restricted.contacts(id),
    consent_at timestamptz NOT NULL,
    expires_at timestamptz NOT NULL,
    unsubscribed_at timestamptz,
    CHECK (expires_at > consent_at AND unsubscribed_at >= consent_at)
);

-- Durable suppression ledger for restore and export checks
CREATE TABLE core.withdrawals (
    public_id text NOT NULL,
    projection_version integer NOT NULL CHECK (projection_version > 0),
    withdrawn_at timestamptz NOT NULL DEFAULT now(),
    reason_code text NOT NULL,
    PRIMARY KEY (public_id, projection_version)
);

-- Current approved projection only
CREATE TABLE publication.public_cases (
    public_id text PRIMARY KEY REFERENCES core.cases(public_id),
    projection_version integer NOT NULL CHECK (projection_version > 0),
    approved_title text NOT NULL,
    sanitized_summary text NOT NULL,
    coarse_location text,
    approved_reference text,
    state_label core.processing NOT NULL,
    organization_name text,
    disposition core.disposition,
    verification_label core.verification NOT NULL,
    overdue boolean,
    published_at timestamptz NOT NULL,
    UNIQUE (public_id, projection_version)
);

-- Reviewed timeline tied to one public revision
CREATE TABLE publication.public_events (
    public_id text NOT NULL,
    projection_version integer NOT NULL,
    sequence integer NOT NULL,
    type text NOT NULL,
    recorded_at timestamptz NOT NULL,
    summary text NOT NULL,
    organization text,
    PRIMARY KEY (public_id, projection_version, sequence),
    FOREIGN KEY (public_id, projection_version) REFERENCES publication.public_cases(public_id, projection_version) ON DELETE CASCADE
);

CREATE FUNCTION core.reject_history_change() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'Append a correction instead' USING ERRCODE = '23514';
END
$$;

CREATE TRIGGER preserve_events BEFORE UPDATE OR DELETE ON core.case_events
FOR EACH ROW EXECUTE FUNCTION core.reject_history_change();

CREATE TRIGGER preserve_receipt BEFORE UPDATE ON private.reports
FOR EACH ROW WHEN (OLD.receipt_id IS DISTINCT FROM NEW.receipt_id
                   OR OLD.received_at IS DISTINCT FROM NEW.received_at)
EXECUTE FUNCTION core.reject_history_change();

CREATE TRIGGER preserve_replay BEFORE UPDATE ON restricted.intake_idempotency
FOR EACH ROW EXECUTE FUNCTION core.reject_history_change();

CREATE TRIGGER preserve_withdrawals BEFORE UPDATE OR DELETE ON core.withdrawals
FOR EACH ROW EXECUTE FUNCTION core.reject_history_change();

CREATE FUNCTION core.check_redirect() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (
        WITH RECURSIVE ancestors(id) AS (
            SELECT NEW.canonical_case_id
            UNION
            SELECT c.canonical_case_id FROM core.cases c JOIN ancestors a ON c.id = a.id
        )
        SELECT FROM ancestors WHERE id = NEW.id
    ) THEN
        RAISE EXCEPTION 'Case redirect cycle' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END
$$;

CREATE TRIGGER no_merge_loop AFTER INSERT OR UPDATE OF canonical_case_id ON core.cases
FOR EACH ROW WHEN (NEW.canonical_case_id IS NOT NULL) EXECUTE FUNCTION core.check_redirect();

CREATE FUNCTION core.check_publication() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT FROM core.withdrawals w WHERE w.public_id = NEW.public_id
               AND w.projection_version >= NEW.projection_version) THEN
        RAISE EXCEPTION 'Suppressed revision' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END
$$;

CREATE TRIGGER block_stale_publication BEFORE INSERT OR UPDATE ON publication.public_cases
FOR EACH ROW EXECUTE FUNCTION core.check_publication();

CREATE FUNCTION core.withdraw_projection() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    DELETE FROM publication.public_cases WHERE public_id = NEW.public_id
        AND projection_version <= NEW.projection_version;
    RETURN NEW;
END
$$;

CREATE TRIGGER remove_projection AFTER INSERT ON core.withdrawals
FOR EACH ROW EXECUTE FUNCTION core.withdraw_projection();

COMMIT;
