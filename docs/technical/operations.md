# Operations, deployment and sustainability

An authorized operator needs to be able to run, maintain and restore Resolba after handover. Before public launch, we need agreement on deployment, backups, staffing and recurring costs.

This draft assumes a deployment that still needs to be built and tested. The operator, budget, hosting jurisdiction and contacts are pending. Live reports require approved data governance and staffed moderation.

## Environments and deployment

- For local work, pin supported Python and Node versions. Run PostGIS, object storage, the API, the server-rendered frontend and the worker with Docker Compose. Use fictional data and placeholders in `.env.example`.
- In staging, use separate databases, storage, keys and test users. Apply migrations and connect only to approved partner sandboxes.
- In production, the operator controls the domain, credentials, backups, storage and deployment accounts. A student's personal account cannot be the sole route to recovery.

Configure the database URL, storage credentials, signing keys, approved origins and partner endpoints, policy version, notification provider and monitoring destination. Scope and rotate keys in a secret manager. Keep environment files and logs out of Git.

1. Review the commit and migration. Take an encrypted backup and test the migration in staging. Add the new schema before moving data. Remove obsolete fields only after clients switch.
2. Test receipt recovery, the public view and access boundaries. Deploy compatible API, worker, frontend and service worker versions. Monitor errors and queue delays.
3. Roll back the application first. Restore the database only with approval. Follow the [recovery procedure](#recovery-after-deletion-or-withdrawal) before reopening access. Verify withdrawals and cache removal after either recovery path.

## Recovery after deletion or withdrawal

The proposed operator owns an encrypted, access-controlled record of recovery decisions outside the application database and its restore cycle. Under Q06 and Q08 the operator and privacy officer must name the custodian, approve the location, define retention and agree on who can reopen access. Until then use fictional records in isolated drills.

1. Record each authorized decision with an ordered entry number, effective time, action and minimal subject reference. For public withdrawals keep the public ID and the highest suppressed revision. For private erasure keep only the approved identifiers needed to remove restored copies. Store a separate time-limited retirement marker for the credential digest. Never copy a secret, report text or photograph into the recovery record.
2. Block affected reads and jobs during a withdrawal or deletion. Confirm the independent record before declaring the action complete. If recording fails, keep the block, escalate to the custodian and reconcile outstanding decisions. Record completion after checking affected files, caches and exports.
3. Restore in isolation with access, intake and workers disabled. Compare the last applied entry with the custodian's latest confirmed entry. Verify continuity, outstanding decisions and the backup date. Keep affected operations closed on any missing entry or uncertain history. Return `replay_unavailable` for affected recovery attempts.
4. Reapply deletions, retirement markers and withdrawals in order. [Reconcile access and dispatch](#reconcile-access-before-reopening). Discard stale jobs and rebuild approved exports. Check private status, replay, media, both downloads and the manifest. Repeat the continuity check before reopening. Record who authorized reopening, the latest applied entry and elapsed time including reconciliation. Count this work against the eight-hour recovery target.

Retire a replay marker only under the approved schedule. While present, it returns 410 on recovery. After expiry, a checked history with no operation returns 409 and cannot create a report. Expiring this marker never permits an old backup to restore deleted content. Keep deletion instructions for the life of every restorable copy or exclude the affected backup from restoration under the approved policy.

### Reconcile access before reopening

The operator must identify a current source outside the restored database for each decision below. Where no separate authority holds the decision, the custodian records it in the ordered recovery record. A failed recording must leave the denial in force. Escalate the gap and block reopening until the custodian confirms continuity. A backup alone cannot establish current permission.

| Decision | Check before reopening |
|---|---|
| Staff and office access | Invalidate pre-restore sessions. Compare memberships, expiry, revocations and active assignment IDs with current grants and assignment history. Require fresh sign-in. Deny a former office even if the backup assigns the case to it. |
| Resident access | Reapply revocations even when the report still exists. Check the operator's current [key versions](security.md#reporter-credential-lifecycle) and retirement markers. Test a surviving receipt and a revoked receipt before enabling private access. |
| Partner identity | Check suspensions, retired credentials and current office mappings against the operator's register. Keep unverified adapters disabled in both directions. |
| Dispatch | Hold restored jobs. Compare stable event IDs with independent attempt records or the recipient's register. Treat a queued job as uncertain if a later send cannot be ruled out. Follow the [dispatch checks](integrations.md#dispatch-during-reassignment) before any retry or successor. |

Check for decisions made during reconciliation before lifting each block. Keep affected reads, writes and workers disabled while any relevant history remains uncertain. If staff cannot bound the gap, keep the service closed. Record unresolved work and elapsed time even if recovery misses the target.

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

The operator sets a monthly cap and names the person who checks spending. Confirm [hosting and recovery responsibilities](data-governance.md#hosting-review) before procurement.

Confirm Resolba's share of fellowship funds before budgeting. Price PostgreSQL and PostGIS, API and worker compute, private storage, outbound transfers, backups, the domain, monitoring, messages and staff time. Estimate storage using case volume, photos per case, bytes per retained copy and retention months. Include exports and backups.

Request quotes after hosting and jurisdiction approval. Set alerts and hard quotas. Exclude paid imagery and AI unless separately approved. The operator must fund ongoing moderation and hosting even under the MIT license.

## Materials we will provide at handover

- Deliver the source, license, architecture decisions, OpenAPI contract and migrations. Pin dependencies and demonstrate a reproducible build and deployment.
- Transfer accounts and secrets securely to the operator. Document rotation, permissions and restore results. Keep credentials out of Git.
- Give the operator partner agreements, restricted contacts, mapping rules, reconciliation steps and open issues.
- Include the privacy notice, impact assessment, retention schedule, processing register and incident and takedown contacts.
- Document pilot results, remaining risks, test outcomes, dataset schemas, licenses and public corrections.
- Confirm who funds maintenance and moderation, who provides support and when releases occur.

At the proposed February progress review, confirm the adoption agreement and March support roster under Q08. Without an agreement by March, keep real intake closed. If already open, close it and notify partners and residents through approved channels. Resolve or transfer every open case under agreement. Secure required records and apply the retention schedule. Disable external credentials and public media as needed. Publish only safe documentation and aggregate outcomes.

## Progressive web app (PWA) rollout and resilience

Use HTTPS, a same-origin API proxy and immutable versioned assets. Revalidate the service worker script. Support the previous API during the agreed upgrade window. Version 0.6 describes a draft contract. No deployed clients have migrated.

Test upgrades with queued drafts. Migrate IndexedDB in a transaction. Offer recovery for unsupported schemas and avoid reloading during uploads. On rollback, disable faulty worker assets without deleting drafts. Check receipt recovery and privacy cleanup.

Keep staff routes, private responses, case data, media and authorization headers out of service worker and distribution caches. Check withdrawals against the current record. Track aggregate queue failures, upload error classes and retry rates. Exclude local content and credentials. Support can explain retry steps but cannot recover evicted browser storage.

Limit database job leases, renew them with heartbeats and hold failed jobs for review after retries. Alert on queue delays and abandoned uploads. Confirm frontend hosting costs, storage transfer charges and evidence retention with the operator.

See the [glossary](../glossary.md) for terms and abbreviations.

## Measuring the review workload

Compare manual and assisted review on equivalent sets of fictional reports with known outcomes. Use the same mix of routine, ambiguous and sensitive examples. Record active staff minutes per new report including corrections, time to first review, oldest waiting report and the share requiring closer review. Exclude retries. Report sample sizes and counts of incorrect links, missed matches and wrong routes alongside time saved.

Agree on queue limits and backup staffing before intake. If demand exceeds capacity, notify the operator, add coverage or pause new intake with an alternative channel. Keep existing receipt access available. Never bypass approval to clear a backlog.
