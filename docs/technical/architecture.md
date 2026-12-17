# System architecture

Resolba will deploy one backend application with separate modules. A single deployment lets the modules share database transactions and keeps operations manageable. We will test frontend prototypes on devices citizens use before choosing a framework.

The proposed stack uses FastAPI with Python and PostgreSQL with PostGIS. SvelteKit with TypeScript is our preferred standalone frontend candidate. ADR 011 calls for a short comparison with React and TypeScript before we decide. The deployment includes one backend, one web frontend, one worker and private file storage. Blockchain, microservices and automated fraud classification are outside the initial release.

![System flow from the citizen PWA and agency integrations through the API, storage, outbox worker, and public projection](../assets/diagrams/architecture.png)

[Editable Excalidraw diagram](../assets/diagrams/architecture.excalidraw)

See [how Resolba routes reports across services](../for-humans/workflows/service-workflow.md) for the proposed pilot workflow.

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

Keep case rules independent of FastAPI routes and external clients. Partner adapters translate incoming events into commands. Each module owns its writes and exposes an interface to other modules. Repositories handle storage and transactions.

The proposed layout uses `backend/app/{api,domain,services,adapters,db,workers}`, `tests/{unit,integration,e2e}`, `migrations` and `infra`. For SvelteKit, use `frontend/src/{routes,lib,service-worker}`. Revisit that layout if the team chooses React.

The registry holds [House proposals](integrations.md#house-proposal-records) alongside other source records. Reviewers can enter references manually. Intake never waits for the House portal. A later batch import can use the same registry without changing the reporting form.

## How we save changes consistently

Check the caller's permission and expected version. In one database transaction, lock the case or compare its version, enforce workflow rules, save the event, invalidate any outdated public view and queue follow-up jobs. Return success after the commit. Scope the idempotency key to the actor or channel and store the request body hash. Return HTTP 409 if the same key arrives with a different request. Anonymous intake uses a client-generated per-report secret and stable key for retries, including after the risk session expires. See [offline reporting](offline-protocol.md).

Make external calls outside the transaction. The worker claims jobs with `FOR UPDATE SKIP LOCKED` and a lease. It stores the provider receipt before acknowledging the job. Delivery can run more than once, so each operation must tolerate retries. Store the provider idempotency key and reconcile ambiguous timeouts manually before resending. Withdraw public records synchronously and invalidate caches promptly. Background generation can lag but must respect withdrawals. Use a short cache lifetime and `no-store` headers on private responses.

## How we handle evidence files

Issue an upload session for one report. Use rate limits and an accessible challenge when abuse risk warrants it. A resident can upload without an account.

The worker checks the byte limit and file signature in quarantine. It decodes the image under resource limits, computes a digest and extracts permitted metadata. Reject unsupported or malicious files. Keep the received bytes private and label any processing the device performed. Retain originals separately only under an approved formal evidence policy.

A reviewer checks a sanitized copy for identifying details before publication. Never expose a direct link to a private object. If validation fails, keep the report and let the resident retry the file.

## How we propose to deploy the service

- In development, run the API, frontend, worker, PostGIS and a local S3-compatible store with Docker Compose. Seed fictional records. Check formatting, types, unit tests, migrations, browser flows and privacy in continuous integration.
- In staging, match the production layout with separate credentials and databases. Use fictional personal data.
- In production, use managed PostgreSQL with PostGIS, encrypted backups, private object storage and separate containers for the API and worker. Check service health. Restrict administrative access and outbound partner destinations. Use TLS and managed secrets.

The frontend needs a runtime for server rendering. Serve static assets through an approved domain or content delivery network. Proxy browser requests to the API on the same origin or an approved equivalent. Partner systems call the API directly. The operator still needs to approve hosting and cost.

## Monitoring service health and handling failures

Log request and event IDs, status, duration and a safe error code. Exclude report text, tokens, email addresses, coordinates and image links. Alert on old jobs, bursts of failures, storage growth, database errors, failed backups and unauthorized access.

Track delivery and publication separately. If the API fails, offer draft storage or retry. Keep partner jobs queued with a visible internal status during an outage. Show unknown when geometry is missing. Withdraw unsafe public records and log the reason. If a partner disconnects, disable its adapter and follow the approved tracking plan.

## Why the pilot uses one application

One application lets two developers commit case changes and queued work together. Separate portal backends would duplicate moderation and privacy checks. Store current state and an append-only journal of safe events so staff can trace changes without replaying every event.

Only publish reviewed fields. A raw database export could disclose private information permanently. Limit imports to records reviewers can reconcile across identifier systems. These choices still need partner review.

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

Generate help and landing pages ahead of time. Render search results and public cases on the server. Keep staff screens online. Fetch public cases and media over the network so withdrawals take effect. Exclude private and staff routes from the service worker cache.

Use system fonts and split code by route. Load maps on request. Measure against the [performance budgets](requirements.md). Keep the database queue until measured demand justifies a separate broker. The Python worker limits concurrent image jobs. Persist leases, retries and failures across restarts. Compare representative workloads before changing languages.

See the [offline protocol](offline-protocol.md) for recovery and caching. The [test plan](testing.md) defines the framework comparison and release checks.

See the [glossary](../glossary.md) for terms and abbreviations.
