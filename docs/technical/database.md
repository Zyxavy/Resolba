# Database design and checks

The [SQL baseline](../../specs/schema.sql) translates the [logical model](domain-model.md) into a proposed PostgreSQL database with PostGIS. Use the [field dictionary](data-dictionary.md) for types, nullability and references. B03 owns local setup. B05, B06 and B27 cover the first source, report and replay transactions. Convert the reviewed baseline into versioned migrations when the backend exists.

## Storage changes for draft 0.5

The [SQL baseline](../../specs/schema.sql) and [dictionary](data-dictionary.md) describe the earlier design. They cannot store every draft 0.5 request. The following changes belong in the first migration review. None has run.

| Record | Proposed change and invariant |
|---|---|
| Private report | Restrict issued receipt IDs to the [22-character format](api.md#changes-in-draft-05). The current check permits 1 to 100 characters. Extend the submitted reference field list to allow optional `source_version`. The old JSON constraint rejects it. Keep the submitted edition immutable. |
| Repair observation | Keep a private association between the claim reference, report link and repair cycle. Verify that link and cycle refer to the same case. Retain the original association on each follow-up after moving a report or reopening a case. Keep historical unscoped observations pending clarification. |
| Prior ticket | Keep the issuer and exact external reference together. Record the case association, status, actor, proof, reason and both times in private history. Permit one current verified case per issuer and ticket. Keep conflicting matches pending. Enforce unique source events per issuer and ticket. The ticket must exist independently of deliveries. |
| Relay | Bind the event to one earlier reply and one active report link in the same case. Record private proof and receipt time. Prevent duplicate relay evidence for the same reply and link. Keep the recipient mapping out of shared case history. |
| Delivery | Store the original assignment ID. Require the case and recipient to match it. Freeze the assignment, destination, policy, approvals and event ID together. The existing trigger protects only the payload and event ID. Follow the [final dispatch check](integrations.md#dispatch-during-reassignment). |
| Publication | Require exactly one grant for each reviewed media ID and revision. Verify case ownership and current derivative approval in the same transaction as the projection. Refuse the entire replacement on any mismatch. |
| Recovery | Keep withdrawal history and credential retirement markers in [independent recovery records](operations.md#recovery-after-deletion-or-withdrawal). A report foreign key cannot be the only way to recover a deletion decision. |

## Local checks

Use a new disposable local database called `resolba_scratch`, with PostGIS available and permission to create the extension. Confirm the connection points to that local database. Run from the repository root.

```sh
psql -X -v ON_ERROR_STOP=1 -d resolba_scratch -f specs/schema.sql
psql -X -v ON_ERROR_STOP=1 -d resolba_scratch -f specs/schema-checks.sql
```

The first script commits the schema once. The [second script](../../specs/schema-checks.sql) runs fictional examples inside a transaction and ends with `ROLLBACK`. An unexpected success or error fails the script. Repeat only the checks against the same empty schema. Use a fresh database when changing the baseline.

On 29 December 2026 both scripts passed in a disposable PGlite 0.6.4 session with PostgreSQL 19.0 and PostGIS 3.7. The catalog matched the dictionary for all 42 tables and 326 column names and nullability settings. Repeat on the selected native PostgreSQL build with concurrent connections before accepting the database integration checks.

| [Scenario](testing.md) | What the SQL checks | What remains to test |
|---|---|---|
| C02, C14, C30 | Unmatched intake, required context and leading zeros | Import changes, lookup outages and review UI |
| C03, C28 | Digest binding, distinct scopes, replay uniqueness and receipt stability | Canonicalization, concurrent HTTP retries and lost responses |
| C07, C09 | Historical links, single active assignments and merge cycles | Competing transactions, revoked access and version conflicts |
| C08, C10, C11 | Required receipt reference, cycle ownership and decision consistency | Authentic delivery, independent reviewers and reopening |
| C23 | Independent approval for a publisher grant | Revocation across sessions and pending work |
| C43 | Separate time and sequence checks for a reply and its relay | Actor permissions, review and the resident timeline |
| C15 | Geographic coordinate bounds | Boundary datasets, asset type and uncertain observations |
| C13, C40 | Projection withdrawal, timeline removal and stale revision rejection | Export contents, external caches, restored backups and stale workers |

## Checks before commit

The database checks the current cycle when the transaction ends. Create a cycle and set the case pointer in the same transaction. A closed case needs a decision on its current cycle. A duplicate needs a retained case that matches the redirect. Retire the old cycle before starting the next one. The new cycle begins with no disposition and `not_applicable` verification.

The publication trigger compares the new public state to the current case and decision. The service must still lock the case, remove stale projections on change and verify the exact approved snapshot. The publisher must check each media grant against the approved derivative. The database cannot decide whether a description identifies a resident.

An authorized deletion follows the [governance plan](data-governance.md). Ordinary edits preserve original intake fields, receipt data and follow-ups. The service records corrections separately. The operator must define how to remove dependent data, including snapshots and files, during an approved erasure.

## Access boundaries

| Schema | Contents | Intended access |
|---|---|---|
| `core` | Sources, organizations, case state, audit metadata, queue and suppression ledger | Internal services with task-specific grants |
| `private` | Reports, groupings, reviewer notes, observations and referrals | Authorized handlers within their current assignment |
| `restricted` | Digests, encrypted contacts, evidence locators and sensitive details | Dedicated operations after purpose and ownership checks |
| `publication` | Current reviewed case and event fields | Read-only public API through a dedicated reader |

The baseline grants no application roles. Before enabling any client, provision separate non-owner roles and test [access denials](security.md) under the intended runtime identity. Schema separation alone cannot enforce office membership, assessment independence or reporter scope. Keep contact collection, raw location collection, partner delivery and notifications disabled until approved. The optional tables support design review. Keep original files outside the database.

## Transaction boundaries

1. **Intake.** Apply the [retry ordering](offline-protocol.md#processing-order). On first submission, write the report, access digest and replay identity together. A uniqueness conflict requires rereading the committed scope. Use the initial state for the receipt and current state for private status. Never store a plaintext tracking secret. A credential replacement requires a separately reviewed revocation and replay policy.
2. **Mapping.** Append an edition for changed upstream data. Keep ambiguous contract numbers unnormalized until the issuer rule is known. Supersede an approved mapping before inserting its replacement. Preserve the submitted reference independently. Store invalid source coordinates as flagged source data. Only valid spatial values enter geometry columns.
3. **Case changes.** Verify membership and expected version. Lock affected cases in ID order and serialize merges across the whole redirect chain. Use serializable transactions with retry for competing graph changes. End prior links and assignments before creating successors. Apply [transition rules](case-rules.md), increment the version, append an event, invalidate stale public data and enqueue work atomically. The redirect trigger checks the visible graph. It cannot arbitrate concurrent writes by itself.
4. **Closure and reopening.** A cycle stays current while its agency decision is assessed. For a repair, set the decision time and pending verification together. For other decisions use `not_applicable`. On reopening, retire the prior cycle with `closed_at`, start the successor and change the current pointer together. Preserve assessments and their file links.
5. **Evidence and dispatch.** Enforce file count, decode limits, scope, representation and review in the worker. Keep the report after transfer failure. Validate recipient, route, receipt and sender before advancing the case. A stored proof reference alone cannot establish authenticity. Reconcile uncertain attempts before sending again.
6. **Publication.** Lock the case for publication and withdrawal. Approve an explicit revision and insert only reviewed fields. A withdrawal suppresses that revision and earlier ones, removes the matching projection and cascades to its timeline. A later revision requires fresh approval. Retain the ledger independently for [restore and purge checks](operations.md). Reapply it before opening restored data. Never export a joined private row.

The source of truth for field retention, legal holds and deletion remains the [governance plan](data-governance.md). The operator must approve durations, replay markers and backup handling. No automatic purge schedule or production grants are included.
