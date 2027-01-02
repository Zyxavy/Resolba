# Hosting evaluation for the resident pilot

2 January 2027. Proposed under [ADR 017](../adr/README.md#adr-017-service-placement) and [ADR 018](../adr/README.md#adr-018-on-demand-execution) after the [Phase 7.5 browser run](edge-cases.md#phase-75-browser-run). The browser recovered a receipt on local PostgreSQL. No provider has run that test. No account, region, purchase or live pilot has approval.

## Where to run each service

Keep Compose for daily work. For a fictional hosted trial, compare Cloudflare Pages, Cloud Run and Neon against a single regional host serving the shell and API. Run only if Q06 and Q08 allow the locations and billing controls prevent charges. Otherwise keep the experiment local. For a funded pilot, price Supabase if the operator needs staff identity and evidence storage. Compare Railway and Render with the same database so the cost of compute is visible.

Use Singapore as a latency candidate. Measure from the pilot area. Confirm service availability for the exact tier and obtain approval for every processing location, including the edge proxy, logs, backups, identity and support access. An existing operator platform takes precedence if it passes the same checks and has a named support team.

| Component | Placement and reason | Condition for changing it |
|---|---|---|
| Svelte, Vite and service worker | Serve the built shell on [Cloudflare Pages](https://developers.cloudflare.com/pages/functions/pricing/). Invoke a function only for API paths. Keep the reporting form available while the backend starts. | Compare a single regional origin if proxy review, cache invalidation or two release pipelines outweigh the delivery benefit. |
| FastAPI | Test a regional Cloud Run service with bounded concurrency. Keep authorization in FastAPI. | Compare one warm replica and an always-on service if a cold API and sleeping database delay receipt recovery. |
| PostgreSQL and PostGIS | Start with Supabase for a bundled pilot. Use direct migration connections and test the [session pooler](https://supabase.com/docs/guides/database/connecting-to-postgres) if the runtime requires IPv4. Keep application schemas out of exposed data APIs. | Reject any configuration that cannot isolate roles or replay a receipt through rotation. Test the alternatives below. |
| Worker and jobs | No worker for text intake. Later, use authenticated task delivery to a separate handler and a scheduled reconciliation job. Retain the PostgreSQL outbox. | Compare a dedicated worker if polling, queue age or repeated startup dominates the workload. Test EC118 through EC120. |
| Evidence | Compare private Supabase Storage, regional object storage and [R2](https://developers.cloudflare.com/r2/pricing/). Separate quarantine and sanitized copies. | [R2 location hints](https://developers.cloudflare.com/r2/reference/data-location/) cannot guarantee residency. Require approved locations, denied public reads, interruption tests and independent file recovery. |
| Identity | Keep resident access accountless. Use the operator's staff identity provider if available. Otherwise evaluate Supabase Auth with MFA and current membership checks. | Reject stale sessions after revocation under C09 and C23. Check [console roles](https://supabase.com/docs/guides/platform/access-control) separately from application roles. |
| Secrets and delivery | Use operator-owned secret storage with versioned keys and distinct staging credentials. Run reviewed migrations once per release using a separate identity. Keep GitHub Actions for checks and require a release decision. | Verify handover and key recovery with a second administrator. Do not give runtime replicas the migration login. |
| Monitoring and recovery | Keep redacted platform logs, alert on failed health checks, pool waits and old jobs. Add an independent uptime check. Give a second custodian encrypted database exports, object copies and independent withdrawal history. | [Railway deployment checks](https://docs.railway.com/deployments/healthchecks) cover rollout. [Supabase database backups](https://supabase.com/docs/guides/platform/backups) exclude file contents. Rehearse restoration of both stores before relying on them. |

## Compute provider comparison

These are proposed combinations for the same FastAPI service. A database, file bucket or identity product in the same cloud is optional. Confirm the exact region, supported PostGIS version, role privileges and export path separately.

| Candidate | Why choose it | What to verify or pay for |
|---|---|---|
| Google Cloud Run | [Request-based compute](https://cloud.google.com/run/pricing) can [scale to zero](https://cloud.google.com/run/docs/about-instance-autoscaling). Its [HTTP/1 limit](https://cloud.google.com/run/quotas) accommodates a single 10 MB photo. [Cloud Tasks](https://cloud.google.com/run/docs/triggering/using-tasks) can wake a private handler. | Measure simultaneous API and database wake-up. Include artifact storage, secrets, logs, network transfer and any minimum instances. Verify that an unauthenticated caller cannot bypass proxy controls at the origin. |
| Azure Container Apps | [Consumption billing](https://azure.microsoft.com/en-us/pricing/details/container-apps/) supports scale to zero. [Queue-based scaling](https://learn.microsoft.com/en-us/azure/container-apps/scale-app) fits a later Service Bus worker. Prefer it if the operator already runs Azure and Entra ID. | Test scale rules, managed identity permissions, ingress limits and queue redelivery. Price idle replicas, log ingestion, networking and the messaging tier. |
| AWS Lambda | [Invocation billing](https://aws.amazon.com/lambda/pricing/) suits brief, irregular work such as notifications. Compare SQS for retries and S3 for objects. | A [synchronous invocation](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html) accepts 6 MB. A 10 MB upload cannot pass through it. A direct upload would require a separate ADR 016 contract review. Include the HTTP adapter, gateway and connection management. |
| AWS ECS on Fargate | Keep the FastAPI container and streamed uploads. [ECS Express Mode](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/express-service-overview.html) configures ingress and scaling. A strong option for an AWS operator. | [Running tasks consume resources](https://aws.amazon.com/fargate/pricing/) while waiting for traffic. Price the load balancer, network path, logs and minimum task count. Test failover during an upload. |
| Cloudflare Containers | [Container execution](https://developers.cloudflare.com/containers/pricing/) alongside Pages and R2 could consolidate vendors. | Review [Worker and Durable Object routing](https://developers.cloudflare.com/containers/platform-details/architecture/), paid plan eligibility, placement near PostgreSQL and portability. A static Pages deployment does not run the current Python service. |
| Railway or Render | Familiar deployment for one web service and a separate worker. Compare [metered usage](https://docs.railway.com/pricing) with [fixed service sizes](https://render.com/pricing). | Include team access, background processes, idle capacity and bandwidth. Prefer this route if the team spends less time on deployments and incident recovery. |
| Operator-managed infrastructure | Reuse approved identity, network, procurement and on-call support. An existing deployment team may shorten handover. | Include maintenance hours, patching, backups and incident response. Require the same timed restore and denial tests. |

### Compare the same workload

Run the same image and database first. Change only the compute host. Then change the database while holding compute constant. Measure a cold request after inactivity, a warm burst, sustained demand and a worker backlog. Repeat after a release with old and new replicas serving concurrently. Compare the [trial and stress assumptions](phase-7-15.md#workload-and-capacity) separately.

* The [current API](../../backend/resolba/main.py) allows five pooled connections per process with no overflow. Three replicas with one process each can use 15 connections. Two overlapping sets can use 30 before workers and administrators. Use the provider's actual connection ceiling to set limits. Measure pool waits and retry behavior.
* The current health check queries PostGIS. Frequent probes and database polling can prevent idle suspension. Separate process liveness, database readiness and external availability monitoring. Record their effect on billed time.
* Preserve one browser origin. Route API calls before the shell fallback. Disable shared caching on all private responses and errors. Check that a 429 keeps its retry delay, a lost 201 recovers as 200 and a withdrawn file stays unavailable. Inspect edge and origin logs for report paths and credentials.
* Compare the full monthly bill at the same recovery level. Include idle database time, backup history, object operations, cross-cloud traffic in both directions, worker retries, gateway or load balancer, monitoring, team access and support hours. Price a warm instance separately. Billing alerts alone do not enforce the free-development rule.

## Database alternatives

For the free demo, [Render Free](https://render.com/docs/free) sleeps after 15 minutes without incoming traffic. [Railway Free](https://docs.railway.com/pricing/free-plan) selects the region for services without a volume. Use it only if the operator accepts that placement. Recheck [Render workspace membership](https://render.com/docs/platform-features-by-plan) before inviting another administrator.

| Candidate | When it fits | Deciding experiment |
|---|---|---|
| [Supabase](https://supabase.com/pricing) | The operator needs database, staff login and private files. | Check PostGIS, schema exposure and grants. Restore deleted objects separately. Test idle pauses on Free. |
| [Neon](https://neon.com/pricing) | A text-only pilot or an operator with identity and storage already in place. | Compare cold and warm receipts. The current health endpoint queries PostGIS. Check whether probes or outbox polls keep compute awake. Separate liveness from readiness before using scale-to-zero. |
| [PlanetScale Postgres](https://planetscale.com/pricing) | A separately funded trial of provisioned capacity. Compare single node and high availability separately. | The [extension catalog](https://planetscale.com/docs/postgres/extensions) lists PostGIS 3.6.4. Repeat spatial fixtures, migrations, role grants and recovery against local 3.7. Confirm the [region](https://planetscale.com/docs/plans/regions) and backup terms. |
| Render Postgres | Render hosts the API and worker and the operator prefers [private database connections](https://render.com/docs/postgresql-creating-connecting). | Verify [extensions](https://render.com/docs/postgresql-extensions), migration privileges and [restore windows](https://render.com/docs/postgresql-backups). [Free databases expire](https://render.com/docs/free). Exclude them from durable trials. |

## What must change before a hosted trial

1. Keep the [local database guard](../../backend/resolba/database.py) and [browser override](../../compose.browser.yaml) local. Create a separate hosted configuration with verified TLS, explicit allowed destinations and distinct migration and runtime URLs. The current [image](../../backend/Dockerfile) starts on loopback, runs migrations and creates local keys. A hosted image must listen on its assigned port and load existing keys without generating replacements.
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
