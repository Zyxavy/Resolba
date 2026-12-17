# Operations, deployment and sustainability

An authorized operator needs to be able to run, maintain and restore Resolba after handover. Before public launch, we need agreement on deployment, backups, staffing and recurring costs.

This draft assumes a deployment that still needs to be built and tested. The operator, budget, hosting jurisdiction and contacts are pending. Live reports require approved data governance and staffed moderation.

## Environments and deployment

Local: install pinned supported Python/Node versions, Docker Compose PostGIS, object store, API (application programming interface), SSR frontend and worker. Supply `.env.example` with placeholders only; use synthetic seed. Staging: separate database/storage/keys, migrations, test users, partner sandbox. Production: approved operator controls domain, credentials, backups, storage and deployment accounts; no student personal account as single point of failure. Configuration: database URL, object storage credentials, signing keys, approved origins/adapter endpoints, policy version, notification provider and observability sink. Secret manager, scoped keys and rotation; never commit `.env` or logs.

Release checklist: review commit and migration, encrypted backup, dry-run migrations in staging, smoke core receipt and public view, validate access boundaries, deploy compatible API/worker/frontend and service worker, monitor error/queue lag. Use expand–migrate–contract for destructive schema changes; rollback application first, restore database only under approved recovery decision. Verify withdrawn records and cache purge on rollback/restore. Never restore data without reapplying privacy deletion/redaction ledger.

## Operating procedures and response to common problems

| Event | First action | Follow-up |
|---|---|---|
| API outage | show unavailable/retry; preserve submitted receipts | inspect health and DB, rollback reviewed release, communicate status |
| Delivery queue stuck | pause retries for affected adapter; distinguish sent vs delivered | reconcile provider receipt, retry idempotently or manual review |
| Suspected public PII | withdraw case/media/export and invalidate cache immediately | notify DPO, contain, assess notification and correction |
| Bad source import | pause import and mark stale | compare checksum/version; correct mapping without rewriting report history |
| Storage limit | pause new media with clear UX; preserve text intake if safe | review quarantine lifecycle, budget and quotas |
| Staff account compromise | revoke session/key, pause affected actions | inspect safe audit log, rotate and investigate |
| Backups fail | alert operator; pause risky migrations | repair and verify restore; if prolonged, suspend intake under policy |

Review delivery errors, moderation backlog, service health and backups daily. Review open cases, unresolved mappings, access grants, costs and dependency updates weekly. Each month, run a backup restore drill where feasible, review retention, sample public records for accuracy and coordinate with partners. Set staffing hours and escalation contacts before launch. Publish support hours and the official fallback channel. Student support is limited to agreed hours.

## Sustainability and cost model

The operator sets a monthly cap and names the person who checks spending. Confirm [hosting and recovery responsibilities](data-governance.md#hosting-review-for-the-leyte-pilot) before procurement.

Do not allocate the shared fellowship pool as if awarded solely to Resolba. Budget components: managed PostgreSQL/PostGIS, API + worker compute, private object storage/egress, backups, domain, monitoring, optional messages, moderation/coordination hours. Estimate using pilot case count * average photos * compressed and original bytes * retention months, plus exports/backup overhead; get vendor quotes only after architecture and jurisdiction approved. Set cost alerts and hard quotas. Avoid paid satellite imagery and AI by default. Operator must own ongoing budget and moderation; software being MIT does not make operations free.

## Materials we will provide at handover

- Source, license, architecture/ADR (architecture decision record), OpenAPI and actual migrations; reproducible build, pinned dependencies and tested deployment.
- Operator-controlled accounts, inventory of secrets and rotation (transfer securely, not in repo); access matrix, backup and restore evidence.
- Integration agreements, partner contacts, mapping and reconciliation instructions; outstanding risks and issue backlog.
- Approved privacy notice, PIA (Privacy Impact Assessment), retention schedule, processing register, incident and takedown contacts.
- Pilot outcomes, known limitations, test results, dataset schema and licenses, public correction mechanism.
- Named maintenance and moderation owner, funding, support and release cadence.

If we have no adoption agreement by March, we will stop public intake, notify partners/citizens via approved channels, resolve or transfer outstanding cases under agreement, preserve required records securely and purge data according to approved schedule, disable external credentials and public media as needed. Publish only safe static documentation/aggregate outcomes; never abandon a live complaint queue.

## Progressive web app (PWA) rollout and resilience

Serve HTTPS, same-origin API proxy and versioned immutable static assets; service worker script must revalidate. Release compatible API and client schemas; test upgrade with unsent drafts, do not force reload mid-upload, migrate IndexedDB transactionally and retain an explicit recovery path for unsupported schemas. Keep old API version supported for agreed client upgrade window; our API 0.2 draft is a pre-implementation contract, not a deployed migration. Staff/private routes, case/media responses and authorization headers must never enter CDN or service-worker caches. Keep a no-cache withdrawal check. Rollback disables faulty worker assets safely without deleting unsent drafts, and verifies receipt recovery and privacy purge. Monitor only aggregate queue failures, upload error classes and retry rates, never local report content or credentials. Offline browser storage is not a backup: support can explain manual retry or loss, not guarantee recovery. Use bounded DB job leases, heartbeat, retry and review of failed jobs held for manual attention; alert queue lag and orphan upload sessions. Confirm frontend runtime cost/hosting, object storage egress, and evidence retention with operator before rollout.

## Abbreviations used in this document

**DPO** (Data Protection Officer); **PIA** (Privacy Impact Assessment); **PII** (personally identifiable information); **API** (application programming interface); **ADR** (architecture decision record); **PWA** (progressive web app); **SSR** (server-side rendering); **UX** (user experience); **HTTPS** (Hypertext Transfer Protocol Secure); **CDN** (content delivery network); **URL** (Uniform Resource Locator); **DB** (database).

For explanations of these and other technical terms, see our [glossary](glossary.md).
