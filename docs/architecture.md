# System architecture

Resolba will deploy one backend application with separate modules. A single deployment lets the modules share database transactions and keeps operations manageable. We will test frontend prototypes on devices citizens use before choosing a framework.

The proposed stack uses FastAPI with Python and PostgreSQL with PostGIS. SvelteKit with TypeScript is our preferred standalone frontend candidate. ADR 011 calls for a short comparison with React and TypeScript before we decide. The deployment includes one backend, one web frontend, one worker and private file storage. Blockchain, microservices and automated fraud classification are outside the initial release.

![System flow from the citizen PWA and agency integrations through the API, storage, outbox worker, and public projection](assets/diagrams/architecture.png)

[Editable Excalidraw diagram](assets/diagrams/architecture.excalidraw)

See [how Resolba routes reports across services](service-workflow.md) for the proposed pilot workflow.

## Our application modules and how they interact

| Module | Responsibility | Interfaces |
|---|---|---|
| registry | imports, external references, mapping, project search | `resolve_reference`, `search_projects` |
| intake | safe repeat submission that does not create a duplicate report, access credential limited to one report or permitted action, report review | `submit`, `review`, `link` |
| cases | transitions, assignment, cycles and event journal | `transition`, `merge`, `split`, `assess` |
| evidence | quarantine, hashes, extraction, derivative redaction | `reserve_upload`, `validate`, `approve` |
| geo | observation storage, versioned validation rules | `evaluate_location`, `review_flag` |
| access | authentication, membership, scope checks, secrets | `authorize(actor, action, resource)` |
| delivery | partner adapters, receipts, retry, reconciliation | `enqueue`, `deliver`, `reconcile` |
| publication | approved public views with sensitive details removed, withdrawal, exports | `publish`, `withdraw`, `snapshot` |
| notifications | opt-in delivery, reminders | `notify`, `unsubscribe` |

Core domain services depend on interfaces, not FastAPI routes or external HTTP clients. Partner adapters translate to core commands. Repository interfaces and transactions isolate storage. Avoid direct cross-module writes. Suggested structure `backend/app/{api,domain,services,adapters,db,workers}`, `frontend/src/{routes,lib,service-worker}` (SvelteKit candidate; adapt if React selected), `tests/{unit,integration,e2e}`, `migrations`, `infra`.

The registry holds [House proposals](integrations.md#house-proposal-records) alongside other source records. Reviewers can enter references manually. Intake never waits for the House portal. A later batch import can use the same registry without changing the reporting form.

## How we save changes consistently

Check the caller's permission and expected version. In one database transaction, lock the case or compare its version, enforce workflow rules, save the event, invalidate any outdated public view and queue follow-up jobs. Return success after the commit. Scope the idempotency key to the actor or channel and store the request body hash. Return HTTP 409 if the same key arrives with a different request. Anonymous intake uses a client-generated per-report secret and stable key for retries, including after the risk session expires. See [offline reporting](offline-reporting.md).

Make external calls outside the transaction. The worker claims jobs with `FOR UPDATE SKIP LOCKED` and a lease. It stores the provider receipt before acknowledging the job. Delivery can run more than once, so each operation must tolerate retries. Store the provider idempotency key and reconcile ambiguous timeouts manually before resending. Withdraw public records synchronously and invalidate caches promptly. Background generation can lag but must respect withdrawals. Use a short cache lifetime and `no-store` headers on private responses.

## How we handle evidence files

Create scoped upload session (anonymous CAPTCHA/rate limits as risk warrants, not mandatory account). Upload to quarantine with size cap; worker decodes bounded image, verifies file signature bytes, computes digest, extracts permitted metadata, re-encodes sanitized derivative, detects unsupported/malicious inputs; reviewer redacts visual identifiers and approves derivative. Retain original bytes only for the approved formal evidence path; standard client-processed uploads are labeled as such and their received bytes are restricted. Approved originals stored separately with narrow access; no public direct object URLs. See security and governance docs. If evidence validation fails, report remains valid and user can retry.

## How we propose to deploy the service

Dev Docker Compose: API (application programming interface), frontend, PostGIS, worker and local S3-compatible service; made-up test records. CI lint/types/unit + migration integration + frontend end-to-end + privacy regression. Staging mirrors production topology but uses no live personal data. Production: managed Postgres with PostGIS and encrypted backups; container API/worker with health checks; SSR-capable frontend runtime and prerendered public assets via approved domain/CDN, same-origin API proxy (or approved equivalent); partner API calls bypass frontend; private object store; TLS; managed secrets; restricted admin access; separate credentials and databases per environment. Provider and budget pending. We do not plan to introduce Redis initially; database queue sufficient at pilot scale; measure before introducing broker. Restrict outbound adapter destinations.

## Monitoring service health and handling failures

Structured logs with request ID, event ID, status, duration and safe error code, never raw report, token, email, GPS (Global Positioning System) or image URL. Alert on queue age, failure bursts, storage growth, database errors, backup failure and unauthorized access. Track delivery and publication separately. If API unavailable show draft/retry not success. If external service unavailable retain queued and visible internal status. If geometry unavailable show unknown. If approved public view unsafe withdraw and record reason. If partner disconnects disable adapter, retain tracking only under approved plan.

## Alternatives we do not plan to use for the minimum viable product (MVP)

Microservices increase distributed transactions and operational burden for our two-person team. Direct portal backends duplicate moderation and privacy. Public raw database export risks irreversible leaks. Automatic nationwide ingestion without mapping between identifier systems makes false matching likely. Full event sourcing unnecessary: current-state records plus append-only safe event journal is simpler. These choices are engineering proposals, not formal partner architecture approval.

## Our proposed stack and delivery choices

| Layer | Proposed choice | Rationale / constraint |
|---|---|---|
| API | FastAPI, Pydantic, SQLAlchemy, GeoAlchemy2, Alembic | Familiarity, typed contracts, Python evidence ecosystem; measure workload first |
| Data | PostgreSQL/PostGIS; GiST and appropriate relational indexes | transactional workflow and spatial queries; no separate search database initially |
| Frontend | SvelteKit + TypeScript candidate; React alternative | SSR/prerender and progressive enhancement; test real devices and handover fit |
| PWA | manifest, service worker (native or Workbox after the prototype comparison), IndexedDB via Dexie candidate | offline shell and explicit outbox, not background-sync-only |
| Evidence | private S3-compatible storage; Pillow/ImageHash in worker | bounded processing, provenance, separate derivatives |
| Maps | lazy-loaded Leaflet or MapLibre only after measuring | text/list fallback; no mandatory map or offline tile cache |
| Quality | Pytest, Vitest, Playwright, GitHub Actions, Docker | reproducible tests, including real-device checks |

We will generate landing and help pages ahead of time, render public cases and search results on the server, and progressively add interactive reporting features. We will load maps only when requested and keep the staff dashboard online-only. SSR is a runtime, not a static-only deployment. Keep staff and private routes outside service-worker cache; public case records and media are network-only initially to preserve withdrawal semantics. Use system fonts, route-level code splitting and explicit performance budgets in [requirements](requirements.md). We will not add Redis/broker until measured queue needs justify it. Python worker performs CPU-bound image work outside request path with bounded concurrency; leases, retries, failed jobs held for manual review, and effects that can be retried without duplication survive restarts. We make no claim about raw processing speed: compare representative workloads before switching languages.

See [offline reporting](offline-reporting.md) for protocol, recovery, and cache rules; [testing](testing.md) for prototype comparison and release gates.

## Abbreviations used in this document

**API** (application programming interface); **ADR** (architecture decision record); **PWA** (progressive web app); **SSR** (server-side rendering); **GPS** (Global Positioning System); **CI** (continuous integration); **MVP** (minimum viable product); **TLS** (Transport Layer Security); **HTTP** (Hypertext Transfer Protocol); **CDN** (content delivery network); **TTL** (time to live); **URL** (Uniform Resource Locator); **DB** (database); **ID** (identifier); **CAPTCHA** (Completely Automated Public Turing test to tell Computers and Humans Apart); **GiST** (Generalized Search Tree).

For explanations of these and other technical terms, see our [glossary](glossary.md).
