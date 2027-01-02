# Hosting evaluation for the resident pilot

2 January 2027. Proposed under ADR 017 after the [Phase 7.5 browser run](edge-cases.md#phase-75-browser-run). The browser recovered a receipt on local PostgreSQL. No provider has run that test. No account, region, purchase or live pilot has approval.

## Where to run each service

Keep Compose for daily work. For a short fictional demonstration with one administrator, try Render Free and Supabase Free if their limits and account rules allow it. Keep the local demo available during a cold start. If both fellows need console access, keep development local until a shared workspace has funding. Never share a login.

For a funded pilot with two administrators, test Railway Pro with Supabase Pro first. Keep Render Pro as the fixed compute comparison. Prefer the operator's existing platform if its team can demonstrate the same access controls, recovery and handover. Check [Railway](https://docs.railway.com/deployments/regions), [Render](https://render.com/docs/regions) and [Supabase](https://supabase.com/docs/guides/platform/regions) for Singapore availability. Measure from the actual pilot area. The operator must approve every processing location, including logs, backups, identity and support access.

| Component | Placement and reason | Condition for changing it |
|---|---|---|
| Svelte, Vite and service worker | Build the frontend once. Serve its static output and FastAPI on one HTTPS origin. Route API requests before the navigation fallback. Cache only the shell. | Consider a separate static host if measured first loads miss the device target. Preserve the same origin through a proxy and repeat the cache and withdrawal tests. |
| FastAPI | Start one always-on web process for the funded pilot. Use the provider's TLS endpoint. Keep database access on the server. | Compare [Railway usage billing](https://docs.railway.com/pricing) with [Render service sizes](https://render.com/pricing) after measuring peak memory, CPU and outbound traffic. |
| PostgreSQL and PostGIS | Start with Supabase for a bundled pilot. Use direct migration connections and test the [session pooler](https://supabase.com/docs/guides/database/connecting-to-postgres) if the runtime requires IPv4. Keep application schemas out of exposed data APIs. | Reject any configuration that cannot isolate roles or replay a receipt through rotation. Test the alternatives below. |
| Worker and jobs | No worker for text intake. Add a separate process from the same release for evidence or approved delivery. Lease PostgreSQL outbox jobs. Give the worker separate grants and no public listener. | Measure queue age and retries before adding another queue service. Keep destination allowlists empty outside an approved sandbox. |
| Evidence | Once approved, use separate private Supabase Storage buckets for quarantine and sanitized copies. Require API authorization on every read. | Switch to private S3 if independent restore, retention or object controls fail. Test denied public access and interrupted uploads before enabling photos. |
| Identity | Keep resident access accountless. Use the operator's staff identity provider if available. Otherwise evaluate Supabase Auth with MFA and current membership checks. | Reject stale sessions after revocation under C09 and C23. Check [console roles](https://supabase.com/docs/guides/platform/access-control) separately from application roles. |
| Secrets and delivery | Use operator-owned secret storage with versioned keys and distinct staging credentials. Run reviewed migrations once per release using a separate identity. Keep GitHub Actions for checks and require a release decision. | Verify handover and key recovery with a second administrator. Do not give runtime replicas the migration login. |
| Monitoring and recovery | Keep redacted platform logs, alert on failed health checks, pool waits and old jobs. Add an independent uptime check. Give a second custodian encrypted database exports, object copies and independent withdrawal history. | [Railway deployment checks](https://docs.railway.com/deployments/healthchecks) cover rollout. [Supabase database backups](https://supabase.com/docs/guides/platform/backups) exclude file contents. Rehearse restoration of both stores before relying on them. |

## Database alternatives

For the free demo, [Render Free](https://render.com/docs/free) sleeps after 15 minutes without incoming traffic. [Railway Free](https://docs.railway.com/pricing/free-plan) selects the region for services without a volume. Use it only if the operator accepts that placement. Recheck [Render workspace membership](https://render.com/docs/platform-features-by-plan) before inviting another administrator.

| Candidate | When it fits | Deciding experiment |
|---|---|---|
| [Supabase](https://supabase.com/pricing) | The operator needs database, staff login and private files. | Check PostGIS, schema exposure and grants. Restore deleted objects separately. Test idle pauses on Free. |
| [Neon](https://neon.com/pricing) | A text-only pilot or an operator with identity and storage already in place. | Compare cold and warm receipts. The current health endpoint queries PostGIS. Check whether probes or outbox polls keep compute awake. Separate liveness from readiness before using scale-to-zero. |
| [PlanetScale Postgres](https://planetscale.com/pricing) | A separately funded trial of provisioned capacity. Compare single node and high availability separately. | The [extension catalog](https://planetscale.com/docs/postgres/extensions) lists PostGIS 3.6.4. Repeat spatial fixtures, migrations, role grants and recovery against local 3.7. Confirm the [region](https://planetscale.com/docs/plans/regions) and backup terms. |
| Render Postgres | Render hosts the API and worker and the operator prefers [private database connections](https://render.com/docs/postgresql-creating-connecting). | Verify [extensions](https://render.com/docs/postgresql-extensions), migration privileges and [restore windows](https://render.com/docs/postgresql-backups). [Free databases expire](https://render.com/docs/free). Exclude them from durable trials. |

## What must change before a hosted trial

1. Keep the [local database guard](../../backend/resolba/database.py) and [browser override](../../compose.browser.yaml) local. Create a separate hosted configuration with verified TLS, explicit allowed destinations and distinct migration and runtime URLs. The current [image](../../backend/Dockerfile) starts on loopback, runs migrations and creates local keys. A hosted image must listen on its assigned port, serve the built frontend and load existing keys without generating replacements.
2. Rehearse the [registry migration](../../backend/migrations/versions/0002_registry.py) on an empty provider project. It creates cluster roles and assumes a local API login. Check who may create roles, own schemas, enable PostGIS and switch roles. Use provider-supported provisioning if necessary. Do not compensate with an elevated API login. Never run the destructive local reset or policy-changing fixtures against a shared database.
3. Replace the in-memory throttle before adding replicas. Keep bounded connection pools and reserve migration headroom. Check proxy logs for private paths and credentials. Keep production records out of preview builds.

## How to choose

Both fellows should obtain [Q06 and Q08 decisions](../for-humans/overview/stakeholders.md) on account ownership, regions, spending, retention and cleanup. For free trials, verify that charges cannot accrue. Keep estimates outside Git. Record actual resource usage for the [trial and stress workloads](phase-7-15.md#workload-and-capacity), including scanning, team seats, idle workers, egress, backups, restore traffic and support. Compare the same redundancy level.

| Owner | Required evidence |
|---|---|
| @Zyxavy | Run C21 with 20 concurrent users. Record cold and warm p95 separately. Target reads below 750 ms and writes below 1.5 seconds excluding media. Record errors, connection waits and idle compute. |
| @STR4T-coder | Repeat C03, C04, C26, C28 and C41 on a phone. Drop a committed reply, restart, recover the same receipt and count one row. Verify no private cache entries and no access with a different token. |
| Both fellows and operator | Race writers during rotation. Rehearse EC113 through EC120, restore to a second installation and reconcile denials before reopening. Require at most 24 hours of loss and safe recovery within eight hours. Measure monthly availability against 99% outside agreed maintenance. Record export, handover and teardown evidence. |

Reject a failed access or recovery check regardless of price. Keep unrun checks open. Hosting selection does not authorize collection of real reports.
