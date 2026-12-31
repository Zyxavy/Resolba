# Domain model and data dictionary

This page describes the logical records. The [field dictionary](data-dictionary.md) lists physical columns and nullability. The [database guide](database.md) explains how to exercise the [proposed schema](../../specs/schema.sql) with fictional data and which rules the service must implement.

Resolba stores budget entries, awarded contracts, physical infrastructure, citizen reports and cases as separate records. It keeps source records and documents how reviewers establish each link. Similar names and identifiers warrant review before a match.

This proposed logical model precedes production migrations. Use universally unique identifiers for internal records unless a field specifies otherwise. Enforce PostgreSQL constraints and foreign keys. Store timestamps in UTC with `timestamptz`, commit revisions in transactions, index public IDs, and use separate schemas for restricted and private records. Keep official reference strings verbatim and store a normalized search value separately. Preserve leading zeros.

![Entity relationships and cardinalities for projects, contracts, location observations, reports, cases, and assignments](../assets/diagrams/domain-model.png)

[Editable Excalidraw diagram](../assets/diagrams/domain-model.excalidraw)

## Project records and their sources

| Entity | Fields (minimum) | Constraints |
|---|---|---|
| projects | id, title, asset_type, lifecycle_stage, source_updated_at, created_at | physical asset or reviewed project grouping; do not synthesize grouping from name match alone |
| contracts | id, project_id nullable, issuing_org_id, contract_id_raw, contract_id_normalized, source_record_id, stage | uniqueness issuer + normalized ID after documented rules; preserve ambiguous collisions for review |
| source_records | id, source_system, dataset, source_key, source_version, retrieved_at, content_hash, source_url, sanitized snapshot | unique source+dataset+key+version; original source stage and disclaimers preserved; raw source access per license |
| external_references | id, source_record_id, project_id nullable, contract_id nullable, mapping_state, method, reviewer_id nullable, reviewed_at, confidence_note | pending rows may have no mapping; approved rows target exactly one project or contract; one active approved mapping per reference unless documented one-to-many mapping added later |
| project_geometry | project_id, source_record_id, geometry, crs, geometry_type, coverage_note, effective_at | WGS84 geometry; no automatic replacement of source coordinate |

Use `house_transparency` and `dpwh_proposals` as Resolba's internal source and dataset names. Keep the stage as `proposal` even after a reviewer links an award. If the publisher supplies no stable key, use a local key tied to the dated document and row or page. Keep filenames and any shared prefix in the sanitized snapshot. Reviewers can use the prefix to find related files. It cannot establish a project or contract match on its own. Review links across editions. Never reuse a BetterGov House reading ID as a House proposal key.

BetterGov's `(bettergov, dpwh, house-reading:848)` identifies a source record. DPWH's `(dpwh, awarded_contract, 220B0106)` identifies a contract. The two examples demonstrate different identifier formats. Their relationship is unverified. A budget line may lead to no physical project, one project or several procurement packages. Keep unresolved mappings pending.

Keep the exact reference submitted with each report, even if its mapping is pending. A case can point to a project, contract or source reference. Record and display the match state. Preserve historical submissions when a source version changes.

### Unmatched intake

Store the following [ReportInput](../../specs/openapi.yaml) values on the private report independently of any resolved match. Apply the original report’s access and retention rules to all of them. Exclude raw values from logs, public projections and exports.

| Request | Private record |
|---|---|
| Required `category` and `description` | `category` and `private_description`, both required |
| Optional `site_context` and `claimed_contract_ref` | Separate nullable text fields with the same names. Preserve leading zeros and free text. |
| Optional `source_reference` | Preserve the exact dataset, project, optional portal and displayed `source_version` as submitted. Preserve omitted fields. Keep `source_record_id` null until a reviewer or trusted lookup resolves the edition. See the [storage changes](database.md#storage-changes-for-draft-05). |
| Optional `observed_at` | Nullable observation time. Keep the server receipt time separate. Compare the original timestamp string on retry before conversion. |

Require at least one of the three context fields. A later match must preserve the original submission. Keep mapping history separately and never fabricate a source snapshot for a failed lookup.

If the form displayed edition A and lookup now returns B, keep A on the private report. Show the discrepancy to the reviewer and leave the match pending. Never replace the submitted edition with B. When no edition was available, record any later verified match separately. The absence of a version never prevents a site-only report.

## Case and evidence

| Entity | Fields (minimum) | Constraints |
|---|---|---|
| reports | id, version, receipt_id unique opaque, suggested_public_id nullable, source_channel, source_event_id nullable, source_record_id nullable, submitted_reference nullable, site_context nullable, claimed_contract_ref nullable, category, private_description, observed_at nullable, received_at, triage_state, private_location nullable, publication_state | partner idempotency scoped by channel+event ID; direct anonymous intake scoped by client token digest + stable key; require category+description and reference or location/context; no public exposure |
| report_access | report_id, digest_key_version, token_digest, expires_at nullable, revoked_at, optional_contact_id | Store only the versioned digest. Follow the [credential lifecycle](security.md#reporter-credential-lifecycle). |
| contacts | id, encrypted_contact, verified_at, purpose, retention_until | separate restricted storage; optional; never exported |
| cases | id, public_id, canonical_case_id nullable, category, processing_state, current_cycle_id nullable, version, created_at, updated_at | unique non-sequential public_id; no self redirect; merge graph acyclic |
| report_case_links | report_id, case_id, linked_at, ended_at nullable, actor_id, reason | at most one active link per report; historical links kept; merge/split transaction |
| case_references | case_id, source_record_id, project_id nullable, contract_id nullable, mapping_state | evidence for association, no assumed equality of IDs |
| case_events | id, case_id, sequence, type, actor_id or service_id, actor_org_id, recorded_at, occurred_at nullable, previous_state, next_state, reason_code, restricted_detail_ref nullable | unique case+sequence; immutable safe metadata, correction/redaction events; private request content separate |
| assignments | id, case_id, organization_id, assignee_id nullable, start_at, end_at, routing_policy_id | at most one active accountable office; CFMC oversight via scoped role |
| resolution_cycles | id, case_id, cycle_no, disposition nullable, retained_case_id nullable, agency_response_at, verification_state, closed_at nullable | one active cycle; on reopen new cycle, retain prior assessment |
| verification_assessments | id, cycle_id, reviewer_id, outcome, evidence_refs, follow_up_ids, rationale, created_at | Retain prior assessments and the [selected observations](database.md#storage-changes-for-draft-06). Exclude the resolving office. |
| evidence | id, report_id nullable, case_id nullable, kind, original_object_key, sha256, mime, bytes, source_type, capture_at nullable, received_at, review_state, retention_until, version | at least one parent; private original; sanitized derivative separate; missing EXIF allowed; no public arbitrary object key |
| location_observations | id, project_id nullable, case_id nullable, source_record_id nullable, evidence_id nullable, point, horizontal_accuracy_m nullable, capture_at nullable, observer_scope, source_type, review_state | valid WGS84 range; accuracy positive if supplied; private by default; never equate camera point and asset extent |
| flags | id, subject_type, subject_id, rule_version, reason_code, confidence_note, review_state, created_at, reviewer_id nullable | use typed references or constrained tables; candidate until reviewed; no public allegation |

Residents add corrections, confirmations and disputes to `private.follow_ups`. The service preserves the original submission. Reviewers select safe entries for `private.report_timeline`. A correction never replaces the original site or the request used for receipt recovery. Link files through `restricted.follow_up_evidence` within the original report.

## Organizations, delivery and publication

| Entity | Fields | Constraints |
|---|---|---|
| organizations, memberships | org_id, name, type, authoritative_office_code; user_id, role, org_id, version, active, requested_by, granted_by, approved_at, revoked_at | revocation effective; no self-escalation |
| deliveries | id, case_id, adapter, dedupe_key, event_id, approved_referral, version, recipient_org_id, external_case_id nullable, state, attempt_count, next_attempt_at, receipt_ref, last_error_code | unique adapter+dedupe_key; external reference scoped to partner; do not log request content/PII |
| outbox | event_id, type, aggregate_id, payload_ref, created_at, processed_at, attempts | transactional creation; worker at-least-once delivery, idempotent consumer |
| public_cases, public_events | public_id, approved_title, sanitized_summary, coarse_location, approved_reference, state_label, organization_name, safe_times, verification_label, projection_version | explicit allowlist, no unrestricted combinations of database records or contact; withdraw/minimal deletion marker on redaction |
| moderation_actions | id, target, reason_code, reviewer_id, decided_at, safe_public_reason nullable, restricted_detail | append decisions; review/appeal separation |
| subscriptions | id, case_id, contact_id, consent_at, unsubscribed_at | scoped opt-in and expiry; no followers identities public |
| policy_versions | id, category, configuration, approved_by, effective_at | thresholds, review policy, retention and routing versioned |

## Data consistency rules and search indexes

Commit the case change, event, new version, invalidation of the old public view and follow-up jobs together. Use row locks or compare the expected version before writing. Enforce foreign keys and unique retry identities. Publish only approved versions. Invalidate cached copies after replacement or emergency withdrawal.

Index the assigned organization and state, public case ID, report source reference, case event sequence and delivery retry time. Use a GiST index for geography. Enforce office scope on the server for every query.

Apply retention rules and legal holds to restricted records and backups. Exclude personal data from event metadata, analytics and retry keys. After deletion, keep only the nonidentifying markers and action history the law permits.

## Offline intake and evidence operation records

| Record | Fields / invariants |
|---|---|
| `intake_idempotency` | digest_key_version, token_digest, idempotency_key, comparison_version, canonical_body_hash, report_id, initial_triage_state, created_at. Commit one replay identity with the report and its access digest. A matching retry returns the receipt. A changed key or body conflicts. |
| `evidence_uploads` (proposed) | report_id, client_evidence_id, expected_byte_count, expected_mime, expected_hash, transformation, received_hash, representation, state, expires_at; unique report+client_evidence_id; retry/reconcile same item; never equate transport completion with approval |
| Client IndexedDB `drafts`, `outbox`, `evidence_blobs` | local IDs, schema version, request content snapshot, consent timestamp, stable key/token, state, attempt metadata, optional attachment blobs; local-only until actual transmission; separate from server domain records |

Reconstruct the original receipt from the immutable receipt ID and received time plus the initial triage state. Apply the [versioned comparison rule](offline-protocol.md#when-two-submissions-match). Keep the retry mapping while the report exists and the token remains valid. If retention or revocation prevents recovery, reject the retry. Never create a replacement report silently. Keep secrets out of logs, exports and staff events.

Use server receipt time for intake. Treat observation and draft times as client claims. Record whether the device sent `client_processed` or `original` bytes, the transformation and version, the digest of received bytes and the declared location source and accuracy. A digest covers only the bytes the server received. See the [offline protocol](offline-protocol.md).

See the [glossary](../glossary.md) for terms and abbreviations.
