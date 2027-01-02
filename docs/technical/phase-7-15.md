# Phase 7.15 architecture review

2 January 2027 · Proposed for review by both fellows · Based on Phase 7.1 at `b56589e`

**Build the first durable receipt locally.** Keep Svelte, one FastAPI application and PostgreSQL 17 with PostGIS. Add a separate worker from the same codebase when the first asynchronous task lands. Keep evidence bytes outside PostgreSQL. Choose the hosted combination after testing the receipt and evidence boundaries with fictional data. No vendor account or live service is required for Phase 7.2.

The [decision log](../adr/README.md) distinguishes team approval from these recommendations. Today [Compose](../../compose.yaml) runs a health endpoint and a disposable database. Its trusted socket, disabled networking and bootstrap role are local conveniences. The browser still uses a simulator. Everything below describes a target unless explicitly measured.

## Workload and capacity

The [MVP](../for-humans/planning/mvp.md) allows reporting without a project match. Two residents can describe one defect and must retain independent receipts. A report can succeed even if every photo fails. Keep the first test to one fictional site, then add an edition-specific reference. Use the existing [API](../../specs/openapi.yaml) and [acceptance cases](testing.md).

These are sizing inputs for experiments, not demand forecasts. Count submissions separately from cases. Start with one synthetic municipality and two offices to exercise reassignment. Use decimal MB and 30 days.

| Scenario | Reports/day | Photos/report | MB/photo | Reports/month | Incoming GB/month |
|---|---:|---:|---:|---:|---:|
| Text rehearsal | 10 | 0 | 0 | 300 | 0 |
| Trial | 100 | 2 | 1 | 3,000 | 6 |
| Stress | 1,000 | 3 | 2 | 30,000 | 180 |

At trial volume, a 25% derivative and one backup of both copies mean 15 GB per monthly cohort if all files remain. Six such cohorts occupy 90 GB. This models capacity only. Q06 sets retention. Count failed uploads, thumbnails, backup versions and logs separately. Three downloads per derivative add 4.5 GB/month. At an assumed 10 KB per report including events and indexes, trial growth starts at 30 MB/month before project imports, spatial indexes, WAL and backups. Measure actual relation sizes and object counts after seeding. Exercise the 10,000,000-byte file limit separately.

Both fellows should replace assumptions with expected catchment, peak bursts, device mix, support hours and review minutes per report. At five minutes each, 100 reports need over eight reviewer hours per day. The [January planning brief](../for-humans/planning/january-4.md) estimates 48 six-hour person-days for both fellows combined. Confirm remaining hours and scope with mentors under Q10. No capacity estimate changes P0 commitments.

## System and deployment

```mermaid
flowchart LR
  R[Resident or public reader] --> Web[Static Svelte shell]
  S[Staff] --> Web
  S --> IdP[Approved identity provider]
  Web -->|Same origin HTTPS| API[FastAPI]
  API -->|Validate identity| IdP
  API --> PG[(PostgreSQL and PostGIS)]
  API --> Q[(Private quarantine)]
  PG <-->|Jobs and outcomes| W[Worker]
  W --> Q
  W --> D[(Private derivatives)]
  API -->|Check approved revision on every read| D
  W -. Approved adapter only .-> P[Receiving office]
  P -. Authenticated event .-> API
```

This is the proposed staging topology. Serve the static Vite build and proxy `/api/v1` under one origin. Keep the offline cache limited to the shell. The public reader gets a dedicated projection role. Do not cache dynamic responses or grant browser database access. Defer SSR until a measured first-visit or discovery problem justifies it. Keep [module ownership](architecture.md#our-application-modules-and-how-they-interact) inside one application. Use separate runtime identities for API, migration, worker and publication. No partner destination in development. Staging gets independent keys, database and buckets, sandbox allowlists and fictional data only.

## Data and transaction boundaries

```mermaid
erDiagram
  REPORT ||--|| REPORT_ACCESS : authorizes
  REPORT ||--|| INTAKE_IDEMPOTENCY : replays
  REPORT ||--o{ EVIDENCE : owns
  REPORT ||--o{ REPORT_CASE_LINK : preserves
  CASE ||--o{ REPORT_CASE_LINK : groups
  CASE ||--o{ ASSIGNMENT : routes
  CASE ||--o{ CASE_EVENT : records
  CASE ||--o{ PUBLIC_REVISION : publishes
  PROJECT ||--o{ SOURCE_RECORD : traces
```

Logical relationships for review, not migration SQL. A submitted reference is a private snapshot and may never match a project. A report has at most one active case link. Preserve past links and assignments. The public revision is a reviewed copy. Never build a public response by serializing a private row.

| Owner | Write and constraint | Failure proof |
|---|---|---|
| Registry | Keep raw source keys, leading zeros, displayed edition or unknown, lookup result and observation time separate. Index the versioned source tuple and enforce one current mapping. | C01, C14. Submit site only, then submit 00042 at A and remap to B. Preserve A. |
| Intake | One transaction writes report, scoped access and replay. Unique case-sensitive 22-character receipt, one replay per report, matching versioned digest and immutable original response. | C02–C04, C28, C41. Race, rollback, rotate keys and retry after a lost reply. |
| Cases | Check scope and expected version under lock. Write event, assignment changes, invalidations and pending job together. Index active links and due jobs. | C09–C12, C39. Race reviewers and reassign before dispatch. |
| Evidence | Unique report and client file ID, expected digest, size, state and object version. Commit approval separately from transfer. | C05, C29. Refuse a different file or owner and preserve the text receipt. |
| Publication | Bind review to exact revision, ordered events and media grants. Withdraw synchronously. | C13, C40. Alter one approved field or restore a withdrawn edition. Deny both. |

Use Alembic as the sole migration history. Reconcile [draft 0.5 and 0.6 gaps](database.md) before translating any baseline table. Never apply the old SQL wholesale. Separate schema owner and non-owner roles, revoke broad grants and test denied reads with real logins. Keep authorization in the application. Use database grants for schema isolation and evaluate row policies with transaction-local identity before allowing any shared tenant access. Prove that reused connections cannot inherit the previous caller's scope.

Start with five pooled connections per API process and two per worker, no overflow, bounded checkout waits and stale connection checks. Reserve admin and migration headroom. Compare total replicas times pool size against the host limit. Use direct connections for migrations. Test transaction pooling separately for driver preparation, session state and locking. Review query plans on representative data before adding indexes. Rehearse empty install, populated upgrade, failed transaction and isolated restore before advancing a migration.

## Submission and recovery

### Phase 7.2 storage boundary

@Zyxavy owns the first two [migration reviews](phase-6-9.md#migration-review). @STR4T-coder checks the browser inputs and private outputs against the contract. Use disposable native PostgreSQL and fictional records. Keep the existing PostGIS revision. Add reviewed Alembic revisions in this order.

1. Separate schema ownership from runtime access. Rehearse direct reads as non-owner roles. Store source keys as text and enforce one current mapping per source tuple. Accept a site without a project. Preserve a submitted edition or its absence when a mapping changes.
2. Store the exact case-sensitive 22-character receipt, original receipt time and initial state. Bind the report, access record and single replay record with matching versioned digests. Keep the comparison version and original response. Keep retirement decisions recoverable independently of report deletion. Apply the [draft corrections](database.md#storage-changes-for-draft-06) for these tables only.

Use transaction fixtures for the [storage checks](edge-cases.md#database-transactions). Test a clean install, populated upgrade and forced failure between writes. Verify the last committed revision and data after a failed upgrade. Rehearse an isolated restore before a destructive change. A successful downgrade alone cannot prove data recovery.

Phase 7.2 ends with storage fixtures. Leave the full importer open. Phase 7.3 adds the intake endpoint and Phase 7.4 proves recovery through that endpoint. Phase 7.5 connects the browser after the malformed response and delayed receipt checks pass. Keep evidence transfers, delivery and hosted services outside Phase 7.2.

### Proposed lock order for intake and rotation

The [credential lifecycle](security.md#reporter-credential-lifecycle) requires a cutoff for the old writer. Two writers can share a lookup key yet disagree on which version to write. Use one database policy record to coordinate the switch. Store version identifiers there. The operator keeps key material outside PostgreSQL.

1. Start a transaction at PostgreSQL's Read Committed isolation level. Read the active version and required lookup versions with `SELECT ... FOR SHARE` on the policy row. Hold that lock through commit. If the row is missing or the process cannot use the current policy, stop and return `503 replay_unavailable`.
2. Derive each required lookup identity. Acquire transaction-scoped advisory locks in ascending order of the actual lock identifiers. Remove duplicates first. A collision can delay another request. Compare full versioned digests to identify the operation.
3. In a fresh statement after acquiring the locks, recheck retirement, access and replay history across all required versions. Return `503 replay_unavailable` for missing history or conflicting matches. Follow the [processing order](offline-protocol.md#processing-order) for a known retirement, replay, changed input or unmatched recovery. Recovery never inserts.
4. For a valid new submission, write the report, access and replay records in one transaction under the active version. Return the receipt only after commit. On lock timeout or transaction failure, roll back. If the commit outcome is unknown, check for the original receipt before any further submission.
5. Before switching, deploy readers that understand both versions. The rotation transaction takes an exclusive row lock on the same policy record before changing the active version. It waits for earlier writers to finish. Once the switch commits, later writers read the new policy or stop. Keep older versions available for dependent records and backups. Use the same policy and scope lock order for changes to a resident's access.

For EC066, hold an old writer open while the switch waits. Release the writer, finish the switch, then resume a stale process. Verify that no old-version insert commits after the switch. Repeat with the old writer rolling back. A new write must use the new version. Both fellows should review the lock order and the failure fixtures before implementing them.

### Lost response

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Intake API
  participant P as Postgres
  B->>B: Freeze credentials and body, persist uncertainty with consent
  B->>A: Submit
  A->>P: Serialize scope and check replay before new validation
  P-->>A: Commit report, access and original receipt
  A--xB: 201 lost
  B->>A: Recover unchanged operation after reload
  A->>P: Look up authorized replay
  P-->>A: Original reference, timestamp and initial state
  A-->>B: 200 with no-store
```

Reject duplicate JSON names before typed parsing. A different token cannot read private status. Ignore late refusals. Accept a valid delayed receipt only when it belongs to the same frozen operation. See [EC001 through EC048](edge-cases.md) for the client checks.

## Evidence and blob storage

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Evidence API
  participant Q as Private storage
  participant W as Worker
  B->>A: Reserve file against receipt and token
  B->>A: Transfer bounded JPEG or PNG
  A->>Q: Write opaque quarantine object
  A->>A: Verify bytes and bind object to upload
  B->>A: Complete or check status after interruption
  A->>W: Queue validation through Postgres
  W->>Q: Scan, decode within limits and write sanitized copy
  W->>A: Record provenance for review
```

Start with API-streamed whole files to preserve the existing authenticated PUT and enforce byte limits. Revisit short-lived, single-object presigned uploads if measured API bandwidth or timeouts warrant a contract change. Keep formal resumable originals under B29 pending policy approval. Generate opaque object keys without reporter identifiers. Use separate private quarantine and derivative buckets. No anonymous reads, public bucket or reusable download URLs.

Reserve expected identity in PostgreSQL. Write each attempt to a distinct object, verify byte count and digest, then conditionally attach the winning object in a transaction with its validation job. An identical retry returns that result. A different digest needs a new file ID. Reconcile abandoned objects against active reservations and legal holds before deletion. Never infer success from object existence. Reject suspicious files, strip metadata, retain transformation history and require a human to approve the exact sanitized copy. Track deletion of copies, thumbnails and backup expiry separately.

## Access, publication and operations

- **Residents** use a per-report secret in a header. Never use a receipt alone as authorization. Store only versioned digests on the server. Shared phones keep secrets in memory.
- **Staff** sign in through the approved identity provider. Validate issuer, audience, expiry and session, then check current membership, office and action for each read and write. Require MFA for privileged users. A revoked session must fail even if an earlier token remains valid. Check C09 and C23.
- **Publication** moves from a private event to a reviewed revision to an approved projection. Recheck grants when serving media. Withdrawal closes reads immediately, invalidates exports and queues cleanup. Keep agency claims separate from independent verification.
- **Delivery** uses a PostgreSQL outbox with leased jobs and bounded retries. Recheck assignment and revocation immediately before sending. A timeout after dispatch goes to reconciliation before another send. Measure oldest due job and duplicate attempts before adding Redis or a managed queue.
- **Location** uses PostGIS with GiST indexes for candidate search. Preserve provenance, accuracy and unknown coordinates. Defer maps and geocoding until licensing and privacy review. Never send raw reporter coordinates to a third party by default.
- **Observability** starts with redacted request IDs, status, duration, pool waits, retry outcomes, queue age and restore timestamps. Exclude bodies, tokens, exact locations and private paths. Add OpenTelemetry across API and worker if correlation is difficult. Evaluate Sentry only after testing redaction on fictional failures.
- **Release** builds immutable artifacts once, tests compatible migrations in staging, then requires operator approval. Roll back code only while schemas remain compatible. Stop writes on incompatible migrations. No automatic production deploy.

```mermaid
flowchart LR
  Failure[Outage or failed migration] --> Stop[Close intake, reads and jobs]
  Stop --> Restore[Restore encrypted database and object backups in isolation]
  Restore --> Ledger[Reconcile independent denial and withdrawal history]
  Ledger --> Check{Complete and verified?}
  Check -->|No| Stop
  Check -->|Yes| Verify[Check counts, files, permissions and stale jobs]
  Verify --> Reopen[Operator reopens in stages]
```

Follow the [operations plan](operations.md). Test C22 and C40 with a deleted report, revoked session and withdrawn image that predate the restore but postdate the backup. Require encrypted daily backups, maximum 24 hours of data loss and safe recovery within eight hours including reconciliation (N05). Measure monthly availability against 99% outside agreed maintenance (N04). Q06 and Q08 must name a separate recovery custodian, backup location, on-call owner and account handover process.

## Hosted options to test

The [Phase 7.5 hosting evaluation](hosting-evaluation.md) updates the trial order for a shared workspace and identifies changes required by the running service. The original shortlist below records the earlier comparison.

Use local Compose for development. Limit optional hosted development tests to free tiers with fictional data. Check quotas and disable paid overages before each trial. If a test could incur charges, run it locally where possible and record the hosted result as unverified.

Evaluate paid plans separately for deployment. Compare the full cost of meeting access, recovery and support requirements even if a provider offers a free development tier.

Keep PlanetScale Postgres on the development shortlist for a separately funded trial. Recheck [single-node and high-availability prices](https://planetscale.com/pricing) for the approved region. Include storage, backups, branches and network traffic. Verify the [PostGIS version](https://planetscale.com/docs/postgres/extensions) against local migrations and spatial fixtures. Keep estimates outside Git. A paid trial needs a separate spending decision.

Compare the same workload and recovery obligations on every option. These are documentation findings and proposed experiments. No hosted benchmark or procurement approval exists. Singapore is a latency candidate, subject to the operator's jurisdiction decision.

| Combination | Advantage | Main risk and deciding test |
|---|---|---|
| A. FastAPI and worker on Render, Supabase Postgres, Auth and Storage | First candidate for a two-person team if all three services are needed. One project to administer for data and identity. Keep the API as the only application writer. | [Storage S3 compatibility](https://supabase.com/docs/guides/storage/s3/compatibility) lacks object versioning. Demonstrate independent file backups, restore and export. Verify [PostGIS](https://supabase.com/docs/guides/database/extensions/postgis), restricted schema grants and staff revocation. |
| B. Same compute, Neon, S3 and operator identity | Prefer if the operator supplies identity and wants separate storage. [Neon](https://neon.com/pricing) supports elastic compute and [Singapore](https://neon.com/docs/introduction/regions). | Measure idle wake latency and whether polling or health probes prevent suspension. Verify [extensions](https://neon.com/docs/extensions/extension-explorer), rotation and cross-provider transfer costs. |
| C. Same compute, PlanetScale Postgres, S3 and operator identity | Compare provisioned capacity and [HA options](https://planetscale.com/pricing) for steady demand. | Check [extension versions](https://planetscale.com/docs/postgres/extensions) against local PostGIS 3.7, migration privileges, failover and restore. Price equivalent redundancy. |
| D. Operator-managed PostgreSQL, private object storage and identity | Prefer if an existing platform meets policy and a named team operates it. | Demonstrate upgrade, patching, on-call coverage, backup independence and restore time. Include staff hours when comparing a VPS. |

Keep FastAPI for the trial. Replacing it with a TypeScript service would require another implementation of validation and permission checks. A Supabase-native implementation would move transactions into database functions and require explicit API exposure and role testing. Revisit either only if the receiving team can operate it more easily and it passes the same denial and replay cases.

- **Compute and web.** [Render](https://render.com/docs/regions) offers a [separate worker](https://render.com/docs/background-workers). Compare [Railway](https://docs.railway.com/deployments/regions) and [Fly.io](https://docs.fly.io/reference/regions) if regional capacity or cost blocks it. Start with same-origin static hosting. Consider Cloudflare Pages or Vercel if independent previews justify extra proxy and cache configuration. Test origin restrictions, deep links, offline updates and withdrawal.
- **Objects.** Use [S3](https://aws.amazon.com/s3/pricing/) as the comparison baseline. Evaluate [B2](https://www.backblaze.com/cloud-storage/pricing) for backup copies and [R2](https://developers.cloudflare.com/r2/pricing/) for download-heavy workloads. An [R2 location hint](https://developers.cloudflare.com/r2/reference/data-location/) does not guarantee residency. Verify object integrity, deletion, access logs, region, recovery and export with each candidate.
- **Identity.** Ask for the operator's identity provider before buying a second one. Compare managed staff authentication with Supabase Auth under A. Evaluate Better Auth if adopting a maintained TypeScript authentication service becomes an explicit requirement. Keep office roles, revoked grants and report access in Resolba.
- **Cost.** Use [Supabase](https://supabase.com/pricing), Neon and PlanetScale rate cards linked above. Quote a month at trial and stress volume with the same recovery target. Include API hours, worker idle hours, database minimums, storage, requests, cross-region traffic, backups, restores, logs, DNS, MFA, scanning and support. Check free-tier suspension, overages and account ownership. Keep local estimates outside Git.

## Evidence and remaining decisions

Local runs on 2 January 2027, isolated from the running Compose project. No application tables or live records were used.

| Experiment | Result | Limit |
|---|---|---|
| PostgreSQL 17.12 and PostGIS 3.7, WSL 2, four processors and 4 GB cap. Disposable container, Unix socket, no network. Seed 10,000 synthetic 256-byte values. Synchronize 20 psycopg connections and attempt the same primary key with conflict suppression. | One insert won. An explicit rollback left zero matching rows. A SELECT-only role could not insert. | Demonstrates database primitives. Scoped replay, permissions across offices and rotation remain open. |
| Same session pool, 50 point reads per connection followed by 50 distinct autocommit inserts per connection, no media. Measure client elapsed time with existing connections. | 1,000 reads and 1,000 inserts completed without errors. Median and nearest-rank p95 were 2.97 and 6.24 ms for reads, 3.50 and 7.62 ms for inserts. | One local run, no API, remote network, real query mix or worker. C21 remains open. |
| Python 3.12, Moto 5.2.7 and boto3 1.45.11, socket connections blocked. Write 100 bytes then twice write the expected 10,000,000 synthetic bytes under one quarantine key. Compare SHA-256 after each read. | First comparison failed, next two matched. One current object, zero approved objects, zero current quarantine objects after deletion. | Simulation only. The same key allowed replacement. Require immutable attempt keys and transaction checks. No scanner, IAM, version recovery or provider tested. |

### Review before implementation

1. **Phase 7.2, @Zyxavy and @STR4T-coder.** Review ADR 001 and 013, the proposed data boundaries and the first two [migration reviews](phase-6-9.md#migration-review). Agree on receipt invariants, rotation lock ordering, non-owner grants, upgrade and rollback fixtures. Record decisions and objections in the ADRs. Limit the next implementation to local storage and fictional records.
2. **Before a hosted trial, both fellows.** Get Q06/Q08 constraints, account owner, allowed regions, spending ceiling and deletion procedure. Start with A and B if eligible. Repeat identical migrations, two-connection races, wrong-token reads, upload interruption, authorization denial and restore with isolated fictional projects. Record versions, setup minutes, billable usage and cleanup. Disqualify a failed access or recovery test regardless of price.
3. **Before selecting a host, @Zyxavy.** Test C21 through the API with 20 concurrent users, representative spatial data and worker traffic. Record cold and warm results, duration, errors and pool saturation. Require p95 below 750 ms for reads and 1.5 s for writes excluding media (N03). Restore an export on a second installation and reconcile revoked access and media. Compare measured costs and operations with the operator.
4. **Before live use, both fellows and operator.** Complete device, privacy, backup, authorization, mapping and handover evidence under [G1–G5](requirements.md#release-gates). Keep Bisto, COMPASS and partner access separate from the database choice.
