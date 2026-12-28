# Database design and checks

The [SQL baseline](../../specs/schema.sql) translates the [logical model](domain-model.md) into a proposed PostgreSQL database with PostGIS. Use the [field dictionary](data-dictionary.md) for types, nullability and references. B03 owns local setup. B05, B06 and B27 cover the first source, report and replay transactions. Convert the reviewed baseline into versioned migrations when the backend exists.

## Local checks

Use a new disposable local database called `resolba_scratch`, with PostGIS available and permission to create the extension. Confirm the connection points to that local database. Run from the repository root.

```sh
psql -X -v ON_ERROR_STOP=1 -d resolba_scratch -f specs/schema.sql
psql -X -v ON_ERROR_STOP=1 -d resolba_scratch -f specs/schema-checks.sql
```

The first script commits the schema once. The [second script](../../specs/schema-checks.sql) runs fictional examples inside a transaction and ends with `ROLLBACK`. An unexpected success or error fails the script. Repeat only the checks against the same empty schema. Use a fresh database when changing the baseline.

On 28 December 2026 both scripts passed in a single disposable PGlite 0.6.4 session with PostgreSQL 19.0 and PostGIS 3.7. The catalog matched the dictionary for all 35 tables and 269 column names and nullability settings. The four workflow enums matched the draft API. Repeat on the selected native PostgreSQL build with concurrent connections before accepting the database integration checks.

| [Scenario](testing.md) | What the SQL checks | What remains to test |
|---|---|---|
| C02, C14, C30 | Unmatched intake, required context and leading zeros | Import changes, lookup outages and review UI |
| C03, C28 | Digest binding, distinct scopes, replay uniqueness and receipt stability | Canonicalization, concurrent HTTP retries and lost responses |
| C07, C09 | Historical links, single active assignments and merge cycles | Competing transactions, revoked access and version conflicts |
| C08, C10, C11 | Required receipt reference, cycle ownership and decision consistency | Authentic delivery, independent reviewers and reopening |
| C15 | Geographic coordinate bounds | Boundary datasets, asset type and uncertain observations |
| C13, C40 | Projection withdrawal, timeline removal and stale revision rejection | Export contents, external caches, restored backups and stale workers |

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
