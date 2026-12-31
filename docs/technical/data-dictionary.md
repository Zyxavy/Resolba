# Database field dictionary

This dictionary describes the existing SQL baseline. Review the storage changes for [draft 0.5](database.md#storage-changes-for-draft-05) and [draft 0.6](database.md#storage-changes-for-draft-06) before planning migrations or mapping requests to these columns.

Proposed [PostgreSQL baseline](../../specs/schema.sql) for the [logical model](domain-model.md). See [database checks and responsibilities](database.md) for usage. A nullable field can be absent until known or approved. All times are instants displayed in Philippine time. The SQL defines defaults, checks and indexes.

## core.organizations

Office or partner directory.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `name` | `text` | No | Display name |
| `type` | `text` | No | Organization class |
| `authoritative_office_code` | `text` | Yes | Issuer-supplied office code, preserving zeros |

## core.actors

Human or service identities without login secrets.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `kind` | `text` | No | Principal type |
| `subject_ref` | `text` | No | Opaque identity-provider or local test reference |

## core.memberships

Time-limited staff grants checked on every request.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `user_id` | `uuid` | No | Staff principal → `core.actors` |
| `org_id` | `uuid` | No | Scope of authority → `core.organizations` |
| `role` | `text` | No | Permission group |
| `active` | `boolean` | No | Enabled only after review |
| `granted_by` | `uuid` | Yes | The approver has a record in `core.actors`. |
| `expires_at` | `timestamptz` | Yes | End of grant |
| `requested_by` | `uuid` | No | Actor who requested the grant |
| `version` | `integer` | No | Revision checked before a change |
| `approved_at` | `timestamptz` | Yes | Approval time |
| `revoked_at` | `timestamptz` | Yes | Time the grant ended |

## core.policy_versions

Approved policy snapshots referenced by historical actions.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `category` | `text` | No | Rule family |
| `configuration` | `jsonb` | No | Versioned rules without secrets |
| `approved_by` | `uuid` | No | Approver → `core.actors` |
| `effective_at` | `timestamptz` | No | Start of applicability |
| `expires_at` | `timestamptz` | Yes | Exclusive end |

## core.projects

Reviewed physical asset or grouping.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `title` | `text` | No | Reviewed name |
| `asset_type` | `text` | No | Asset class |
| `lifecycle_stage` | `text` | No | Current stage |
| `source_updated_at` | `timestamptz` | Yes | Publisher update time |
| `created_at` | `timestamptz` | No | Server creation time |

## core.source_records

Sanitized upstream editions, including unmatched proposals.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `source_system` | `text` | No | Publisher namespace |
| `dataset` | `text` | No | Publisher collection |
| `source_key` | `text` | No | Exact identifier or dated row locator |
| `source_version` | `text` | No | Edition identifier |
| `fiscal_year` | `integer` | Yes | Budget year when available |
| `stage` | `text` | No | Stage in this edition |
| `retrieved_at` | `timestamptz` | No | Retrieval time |
| `content_hash` | `bytea` | No | Fingerprint of source bytes |
| `source_url` | `text` | No | Provenance locator |
| `snapshot` | `jsonb` | No | Sanitized fields, original disclaimers and attachment references |

## core.contracts

Award records with unresolved identifier collisions retained.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `project_id` | `uuid` | Yes | Reviewed asset link → `core.projects` |
| `issuing_org_id` | `uuid` | No | Awarding authority → `core.organizations` |
| `contract_id_raw` | `text` | No | Original contract number |
| `contract_id_normalized` | `text` | Yes | Search key once issuer rules resolve collisions |
| `source_record_id` | `uuid` | No | Award edition → `core.source_records` |
| `stage` | `text` | No | Contract stage |

## core.external_references

Reviewed mapping history for each edition.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `source_record_id` | `uuid` | No | Source edition → `core.source_records` |
| `project_id` | `uuid` | Yes | Proposed asset → `core.projects` |
| `contract_id` | `uuid` | Yes | Proposed award → `core.contracts` |
| `mapping_state` | `core.mapping` | No | Review result |
| `method` | `text` | No | Basis for candidate |
| `reviewer_id` | `uuid` | Yes | Deciding reviewer → `core.actors` |
| `reviewed_at` | `timestamptz` | Yes | Decision time |
| `confidence_note` | `text` | Yes | Uncertainty or conflict |
| `ended_at` | `timestamptz` | Yes | Supersession time |

## core.project_geometry

Asset extent by edition, separate from private observations.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `project_id` | `uuid` | No | Asset → `core.projects` |
| `source_record_id` | `uuid` | No | Supporting edition → `core.source_records` |
| `geometry` | `geometry(Geometry,4326)` | No | WGS84 feature |
| `crs` | `text` | No | Stored coordinate system |
| `geometry_type` | `text` | No | Derived feature type |
| `coverage_note` | `text` | Yes | Coverage and limitations |
| `effective_at` | `timestamptz` | No | Applicability time |

## private.reports

Original submissions with mutable review status.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `receipt_id` | `text` | No | Opaque random tracking reference |
| `source_channel` | `text` | No | Origin namespace |
| `source_event_id` | `text` | Yes | Partner event identity |
| `source_record_id` | `uuid` | Yes | Resolved edition if known → `core.source_records` |
| `submitted_reference` | `jsonb` | Yes | Original dataset, project and optional portal |
| `site_context` | `varchar(500)` | Yes | Unmatched site description |
| `claimed_contract_ref` | `varchar(100)` | Yes | Unverified contract string |
| `category` | `varchar(80)` | No | Intake category |
| `private_description` | `text` | No | Verbatim report |
| `observed_at` | `timestamptz` | Yes | Claimed observation time |
| `received_at` | `timestamptz` | No | Server receipt time |
| `triage_state` | `core.triage` | No | Current screening state |
| `private_location` | `geometry(Point,4326)` | Yes | Optional approved private point |
| `publication_state` | `text` | No | Moderation status only |
| `version` | `integer` | No | Revision checked before a change |
| `suggested_public_id` | `varchar(200)` | Yes | Original advisory match, subject to publication review |

## restricted.contacts

Optional contact kept apart from tracking credentials.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `encrypted_contact` | `bytea` | No | Encrypted destination |
| `verified_at` | `timestamptz` | Yes | Verification time |
| `purpose` | `text` | No | Approved use |
| `retention_until` | `timestamptz` | No | Review or erase by |

## restricted.report_access

One scoped credential per report.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `report_id` | `uuid` | No | Protected submission → `private.reports` |
| `token_digest` | `bytea` | No | Keyed digest only |
| `expires_at` | `timestamptz` | Yes | Credential expiry |
| `revoked_at` | `timestamptz` | Yes | Revocation time |
| `optional_contact_id` | `uuid` | Yes | Optional alerts only → `restricted.contacts` |

## restricted.intake_idempotency

Immutable replay identity for anonymous intake.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `token_digest` | `bytea` | No | Same keyed digest as access record |
| `report_id` | `uuid` | No | Original submission → `private.reports` |
| `idempotency_key` | `varchar(128)` | No | Frozen client operation key |
| `comparison_version` | `integer` | No | Canonicalization rule |
| `canonical_body_hash` | `bytea` | No | Fingerprint before source resolution |
| `initial_triage_state` | `core.triage` | No | State returned on replay |
| `created_at` | `timestamptz` | No | Atomic intake time |

## core.cases

One actionable issue with an independent public identifier.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `public_id` | `varchar(200)` | No | Random public identifier |
| `canonical_case_id` | `uuid` | Yes | Retained case after merge → `core.cases` |
| `category` | `text` | No | Reviewed issue category |
| `processing_state` | `core.processing` | No | Office workflow stage |
| `current_cycle_id` | `uuid` | Yes | Current resolution cycle in this case |
| `version` | `integer` | No | Optimistic concurrency counter |
| `created_at` | `timestamptz` | No | Creation time |
| `updated_at` | `timestamptz` | No | Latest change time |

## private.report_case_links

Reviewed grouping history.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `report_id` | `uuid` | No | Linked report → `private.reports` |
| `case_id` | `uuid` | No | Target issue → `core.cases` |
| `linked_at` | `timestamptz` | No | Start of link |
| `ended_at` | `timestamptz` | Yes | End of link |
| `actor_id` | `uuid` | No | Reviewer → `core.actors` |
| `reason` | `text` | No | Private rationale |

## core.case_references

Case associations to source editions and reviewed targets.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `case_id` | `uuid` | No | Issue → `core.cases` |
| `source_record_id` | `uuid` | No | Edition → `core.source_records` |
| `project_id` | `uuid` | Yes | Asset candidate → `core.projects` |
| `contract_id` | `uuid` | Yes | Award candidate → `core.contracts` |
| `mapping_state` | `core.mapping` | No | Review state |

## core.assignments

Accountable office history.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `case_id` | `uuid` | No | Assigned issue → `core.cases` |
| `organization_id` | `uuid` | No | Responsible office → `core.organizations` |
| `assignee_id` | `uuid` | Yes | Individual handler → `core.actors` |
| `start_at` | `timestamptz` | No | Assignment time |
| `end_at` | `timestamptz` | Yes | Release time |
| `routing_policy_id` | `uuid` | No | Applicable routing rule → `core.policy_versions` |

## core.resolution_cycles

Distinct decisions across reopenings.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `case_id` | `uuid` | No | Owning issue → `core.cases` |
| `cycle_no` | `integer` | No | Sequence within case |
| `disposition` | `core.disposition` | Yes | Agency finding |
| `agency_response_at` | `timestamptz` | Yes | Time of decision |
| `verification_state` | `core.verification` | No | Independent result |
| `closed_at` | `timestamptz` | Yes | Cycle retired on reopening |
| `retained_case_id` | `uuid` | Yes | Case that remains actionable after duplicate closure |

## restricted.event_details

Removable sensitive detail kept outside audit history.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `detail` | `text` | No | Private explanation |

## core.case_events

Append-only workflow metadata.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `case_id` | `uuid` | No | Issue → `core.cases` |
| `sequence` | `integer` | No | Order within case |
| `type` | `text` | No | Event code |
| `actor_id` | `uuid` | No | Staff or service → `core.actors` |
| `actor_org_id` | `uuid` | No | Acting organization → `core.organizations` |
| `source` | `text` | No | Origin namespace |
| `recorded_at` | `timestamptz` | No | Server time |
| `occurred_at` | `timestamptz` | Yes | Source time |
| `previous_state` | `core.processing` | Yes | Prior stage |
| `next_state` | `core.processing` | No | Resulting stage |
| `reason_code` | `text` | No | Controlled reason |
| `restricted_detail_ref` | `uuid` | Yes | Opaque removable detail locator |
| `related_event_id` | `uuid` | Yes | Original office reply or progress note for a relay |

## restricted.evidence

Private files with separately reviewed derivatives.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `report_id` | `uuid` | Yes | Originating submission → `private.reports` |
| `case_id` | `uuid` | Yes | Associated issue → `core.cases` |
| `kind` | `text` | No | Evidence class |
| `original_object_key` | `text` | No | Private storage locator for received bytes |
| `sha256` | `bytea` | No | Digest of received bytes |
| `mime` | `text` | No | Verified pilot media type |
| `bytes` | `bigint` | No | Received size |
| `source_type` | `text` | No | Acquisition method |
| `representation` | `core.representation` | No | Original or client copy |
| `transformation` | `text` | Yes | Processing and software version |
| `capture_at` | `timestamptz` | Yes | Claimed capture time |
| `received_at` | `timestamptz` | No | Server time |
| `review_state` | `text` | No | Review status |
| `retention_until` | `timestamptz` | No | Review or erase by |
| `version` | `integer` | No | Revision checked before a change |

## restricted.evidence_uploads

Independent file retries under a report.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `report_id` | `uuid` | No | Parent scope → `private.reports` |
| `client_evidence_id` | `uuid` | No | Stable client file identifier |
| `expected_byte_count` | `bigint` | No | Declared size |
| `received_hash` | `bytea` | Yes | Completed transfer digest |
| `representation` | `core.representation` | No | Submitted variant |
| `state` | `text` | No | Transfer status |
| `expires_at` | `timestamptz` | No | Session expiry |
| `evidence_id` | `uuid` | Yes | Final file in this report |
| `expected_mime` | `text` | No | Declared pilot image type |
| `expected_hash` | `bytea` | No | Expected digest of the incoming file |
| `transformation` | `text` | Yes | Processing method and software version |

## private.verification_assessments

Independent reviewer decisions.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `cycle_id` | `uuid` | No | Reviewed decision → `core.resolution_cycles` |
| `reviewer_id` | `uuid` | No | Independent actor → `core.actors` |
| `outcome` | `core.verification` | No | Recorded result |
| `rationale` | `text` | No | Private reasoning |
| `created_at` | `timestamptz` | No | Assessment time |

## restricted.assessment_evidence

Supporting files for each assessment.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `assessment_id` | `uuid` | No | Review → `private.verification_assessments` |
| `evidence_id` | `uuid` | No | Authorized file → `restricted.evidence` |

## private.location_observations

Observed point with uncertainty.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `project_id` | `uuid` | Yes | Candidate asset → `core.projects` |
| `case_id` | `uuid` | Yes | Issue → `core.cases` |
| `source_record_id` | `uuid` | Yes | Edition → `core.source_records` |
| `evidence_id` | `uuid` | Yes | Supporting file → `restricted.evidence` |
| `point` | `geometry(Point,4326)` | No | Longitude and latitude |
| `horizontal_accuracy_m` | `numeric` | Yes | Accuracy in metres |
| `capture_at` | `timestamptz` | Yes | Observation time |
| `observer_scope` | `text` | No | Observer class |
| `source_type` | `text` | No | Origin method |
| `review_state` | `text` | No | Review outcome |

## private.flags

Review candidates with one typed subject.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `report_id` | `uuid` | Yes | Report subject → `private.reports` |
| `case_id` | `uuid` | Yes | Issue subject → `core.cases` |
| `evidence_id` | `uuid` | Yes | File subject → `restricted.evidence` |
| `source_record_id` | `uuid` | Yes | Edition subject → `core.source_records` |
| `rule_version` | `text` | No | Evaluation version |
| `reason_code` | `text` | No | Flag category |
| `confidence_note` | `text` | Yes | Limitations |
| `review_state` | `text` | No | Decision status |
| `created_at` | `timestamptz` | No | Evaluation time |
| `reviewer_id` | `uuid` | Yes | Reviewing actor → `core.actors` |

## private.deliveries

Authorized referrals and reconciliation.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `case_id` | `uuid` | No | Issue → `core.cases` |
| `adapter` | `text` | No | Partner namespace |
| `dedupe_key` | `text` | No | Stable dispatch identity |
| `recipient_org_id` | `uuid` | No | Destination → `core.organizations` |
| `routing_policy_id` | `uuid` | No | Approved route → `core.policy_versions` |
| `approved_by` | `uuid` | No | Authorizing reviewer → `core.actors` |
| `external_case_id` | `text` | Yes | Partner ticket |
| `state` | `text` | No | Delivery status |
| `attempt_count` | `integer` | No | Attempts so far |
| `next_attempt_at` | `timestamptz` | Yes | Scheduled retry |
| `receipt_ref` | `text` | Yes | Private proof reference |
| `last_error_code` | `text` | Yes | Safe failure category |
| `version` | `integer` | No | Revision checked before a change |
| `event_id` | `uuid` | No | Stable outbound event identifier |
| `created_at` | `timestamptz` | No | Time the reviewer approved dispatch |
| `approved_referral` | `jsonb` | No | Exact approved referral with site and office instructions |

## private.delivery_attempts

Individual dispatch history.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `delivery_id` | `uuid` | No | Referral → `private.deliveries` |
| `attempt_no` | `integer` | No | Retry ordinal |
| `started_at` | `timestamptz` | No | Attempt time |
| `result_code` | `text` | Yes | Safe result category |
| `receipt_ref` | `text` | Yes | Private dispatch evidence |

## private.partner_events

Inbound deduplication and attribution.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `adapter` | `text` | No | Partner namespace |
| `external_event_id` | `text` | No | Upstream event key |
| `delivery_id` | `uuid` | Yes | The reviewer links the event to a record in `private.deliveries` after reconciliation. |
| `received_at` | `timestamptz` | No | Receipt time |
| `case_event_id` | `uuid` | Yes | Accepted update → `core.case_events` |
| `revision` | `integer` | No | Partner revision |
| `payload_ref` | `uuid` | No | Restricted event detail for reconciliation |

## core.outbox

Transactional work queue with renewable leases.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `event_id` | `uuid` | No | Idempotent job identifier |
| `type` | `text` | No | Job type |
| `aggregate_id` | `uuid` | No | Owning record resolved by job type |
| `payload_ref` | `uuid` | No | Private payload locator |
| `created_at` | `timestamptz` | No | Enqueue time |
| `lease_until` | `timestamptz` | Yes | Claim expiry |
| `processed_at` | `timestamptz` | Yes | Completion time |
| `attempts` | `integer` | No | Claim count |

## private.moderation_actions

Decisions and appeals on a single subject.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `case_id` | `uuid` | Yes | Issue → `core.cases` |
| `report_id` | `uuid` | Yes | Submission → `private.reports` |
| `evidence_id` | `uuid` | Yes | File → `restricted.evidence` |
| `reason_code` | `text` | No | Decision code |
| `reviewer_id` | `uuid` | No | Deciding reviewer → `core.actors` |
| `decided_at` | `timestamptz` | No | Decision time |
| `safe_public_reason` | `text` | Yes | Separately approved explanation |
| `restricted_detail_ref` | `uuid` | Yes | Private detail → `restricted.event_details` |

## restricted.subscriptions

Optional consent for notifications.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `case_id` | `uuid` | No | Followed issue → `core.cases` |
| `contact_id` | `uuid` | No | Verified destination → `restricted.contacts` |
| `consent_at` | `timestamptz` | No | Opt-in time |
| `expires_at` | `timestamptz` | No | Consent deadline |
| `unsubscribed_at` | `timestamptz` | Yes | Withdrawal time |

## core.withdrawals

Durable suppression ledger for restore and export checks.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `public_id` | `text` | No | Identifier retained independently of deleted projection |
| `projection_version` | `integer` | No | Last suppressed edition |
| `withdrawn_at` | `timestamptz` | No | Suppression time |
| `reason_code` | `text` | No | Safe reason |
| `correction_instructions` | `text` | No | Steps for recipients to replace the withdrawn edition |

## publication.public_cases

Current approved projection only.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `public_id` | `text` | No | Safe case identifier |
| `projection_version` | `integer` | No | Approved revision |
| `approved_title` | `text` | No | Reviewed title |
| `sanitized_summary` | `text` | No | Reviewed summary |
| `coarse_location` | `text` | Yes | Safe general area |
| `approved_reference` | `jsonb` | Yes | Approved source system, dataset, key, edition and stage |
| `state_label` | `core.processing` | No | Published processing state |
| `organization_name` | `text` | Yes | Reviewed attribution |
| `disposition` | `core.disposition` | Yes | Approved decision |
| `verification_label` | `core.verification` | No | Separate verification outcome |
| `overdue` | `boolean` | Yes | Unknown without approved clock |
| `published_at` | `timestamptz` | No | Approved publication time |

## publication.public_events

Reviewed timeline tied to one public revision.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `public_id` | `text` | No | Public issue |
| `projection_version` | `integer` | No | Published revision |
| `sequence` | `integer` | No | Display order |
| `type` | `text` | No | Reviewed event type |
| `recorded_at` | `timestamptz` | No | Approved display time |
| `summary` | `text` | No | Reviewed text |
| `organization` | `text` | Yes | Approved attribution |

## private.follow_ups

Each resident clarification or correction adds a record.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `report_id` | `uuid` | No | Parent report |
| `kind` | `text` | No | Clarification, correction, confirmation, appeal or dispute |
| `body` | `text` | No | Private follow-up text |
| `received_at` | `timestamptz` | No | Server receipt time |

## private.publication_reviews

The publisher approves a specific revision.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `public_id` | `text` | No | Approved case identifier |
| `projection_version` | `integer` | No | Publication revision |
| `approved_by` | `uuid` | No | Reviewer who approved this revision |
| `approved_at` | `timestamptz` | No | Approval time |
| `snapshot` | `jsonb` | No | Exact approved projection at this revision |

## private.report_timeline

Reviewers select the entries that each resident can see.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `report_id` | `uuid` | No | Parent report |
| `event_id` | `uuid` | Yes | Optional source case event |
| `type` | `text` | No | Resident timeline entry type |
| `summary` | `text` | No | Text the resident may read |
| `approved_by` | `uuid` | No | Reviewer who approved this revision |
| `recorded_at` | `timestamptz` | No | Server recording time |

## restricted.derivatives

Each sanitized file has its own revision and storage key.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `evidence_id` | `uuid` | No | Private file identifier |
| `version` | `integer` | No | Immutable revision of this sanitized copy |
| `object_key` | `text` | No | Private storage locator for the sanitized copy |
| `approved_by` | `uuid` | Yes | Reviewer who approved this revision |
| `approved_at` | `timestamptz` | Yes | Approval time |

## restricted.follow_up_evidence

The follow-up and file must belong to the same report.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `report_id` | `uuid` | No | Parent report |
| `follow_up_id` | `uuid` | No | Follow-up on the same report |
| `evidence_id` | `uuid` | No | Private file identifier |

## restricted.media_grants

A grant links one publication revision to one approved file revision.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `public_id` | `text` | No | Approved case identifier |
| `projection_version` | `integer` | No | Publication revision |
| `media_id` | `text` | No | Public identifier for the approved copy |
| `evidence_id` | `uuid` | No | Private file identifier |
| `derivative_version` | `integer` | No | Approved revision of the sanitized copy |

## restricted.mutation_replays

After intake, the service records each action under the staff member or report that authorized it.

| Field | Type | Nullable | Meaning or target |
|---|---|---|---|
| `id` | `uuid` | No | Internal record identifier |
| `actor_id` | `uuid` | Yes | Acting staff member for a staff operation |
| `report_id` | `uuid` | Yes | Parent report |
| `operation` | `text` | No | Method and operation name |
| `resource_id` | `uuid` | No | Internal target identifier |
| `operation_key` | `varchar(128)` | No | Client key for this action |
| `request_hash` | `bytea` | No | Fingerprint of the request |
| `result_ref` | `uuid` | No | Locator for the committed outcome |
| `expires_at` | `timestamptz` | No | Time to review replay retention |
