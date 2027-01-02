# Phase 7.6 deployment rehearsal

**Local rehearsal passed. Independent rehearsals and hosting approval remain open.** Only fictional text intake, receipt recovery and private status are in scope. Photos, staff workflows, partner delivery and background processing remain outside this release. No cloud resources are needed.

## Repeat the browser check

Both fellows should independently follow the [browser instructions](../../frontend/README.md#phase-75-browser-integration) with a fresh profile and a separate disposable Compose project. Run one project at a time because the loopback port is fixed. Count rows before and after the two automated submissions, before any manual test. Substitute the same project name throughout.

```sh
git rev-parse --short HEAD
docker compose -p resolba-browser75 -f compose.yaml -f compose.browser.yaml exec -T db psql -U postgres -d resolba_local -Atc 'SELECT count(*) FROM private.reports'
```

Require exactly two additional rows. C03 and C28 recover a committed submission after losing its reply. C04 and C26 check private tracking and cleanup after reload on a shared phone. Stop on duplicate writes, exposed credentials or an external send. Record only counts, timing and failures. Keep simulator results separate.

| Runner | Revision and elapsed time | Before and after | Result or next action |
|---|---|---|---|
| Automated local run, 2 January 2027 | `38bfbff`, 16 seconds including build, 8.1 seconds in Playwright | 2 to 4 | Both passed at 360 px. The first run took 16 seconds and went from 0 to 2. |
| @Zyxavy | Pending | Pending | Repeat independently and record any unresolved checks. |
| @STR4T-coder | Pending | Pending | Repeat independently and record any unresolved checks. |

## Exercise the hosted images locally

From the repository root on Linux or WSL with Docker Compose, Bash and OpenSSL, run the following commands.

```sh
docker build --target migrate -t resolba-migrate backend
docker build --target hosted -t resolba-hosted backend
bash backend/tests/rehearse-hosted.sh
```

The [rehearsal](../../backend/tests/rehearse-hosted.sh) creates an internal Docker network, a fresh PostGIS instance, temporary credentials and a short-lived certificate. It publishes no ports and removes the test containers, volumes, network and temporary files on exit. The browser tests above use the local API separately.

At `38bfbff` both images rejected missing configuration. Migration rejected the wrong certificate hostname and reached `0004_intake` with the correct name. PostgreSQL confirmed TLS on the API connection. The API listened on port 8181. Readiness returned 503 before enrollment, 200 afterward and 503 after database shutdown. Liveness stayed at 200. All 47 backend tests passed and mypy checked 19 files.

## Prepare an approved trial

1. Obtain Q06 and Q08 decisions and apply the [hosting evaluation](hosting-evaluation.md#how-to-choose). Require a charge-free development trial, approved processing locations and a named operator. Record the image digests, schema revision and previous working release. Verify a restore before changing an existing database.
2. Use a dedicated PostgreSQL 17 database with PostGIS enabled. Provision separate logins named `resolba_migrator` and `resolba_api`. In the rehearsal the migrator owned the database and had `CREATEROLE`. That alone failed at `CREATE SCHEMA`. Setting `createrole_self_grant = 'set'` for that login let it switch to the newly created owner role. Verify equivalent provider support on a disposable cluster. Stop if the provider cannot isolate these privileges. Keep the API login unprivileged.
3. Use the explicit [Dockerfile targets](../../backend/Dockerfile). The default target is local only. Both hosted targets set `RESOLBA_MODE=hosted`. Set `RESOLBA_DB_HOST`, `RESOLBA_DB_NAME` and optionally `RESOLBA_DB_PORT` (default 5432). Pin `RESOLBA_ALLOWED_DB_HOST` independently in reviewed deployment settings to the exact approved DNS name. Restrict network egress separately. Remove inherited `PG*` settings. Mount the provider CA at `/run/secrets/ca.pem` for hostname-verified TLS.
4. Run the migration job once with only its password at `/run/secrets/resolba_migrator`. Confirm the expected Alembic head before routing traffic. Disable migration access between releases. Never run the Compose bootstrap or destructive tests on a shared installation.
5. On a new installation, have the operator generate a random 32-byte key in secret storage. In one transaction register its SHA-256 fingerprint as version 1 in `restricted.intake_keys` and set the singleton policy to active version 1 with lookup array `{1}`. See the rehearsal for the SQL. On restore, recover the original keys and policy together. Never replace missing keys. Mount each lookup version as raw bytes under `/run/secrets/keys/<version>` and the API password at `/run/secrets/resolba_api`. Mount read-only and grant the container user `nobody` read access. Restart after changing mounts.
6. Run one API process on the assigned `PORT` (default 8080). Use `/livez` for restarts and `/readyz` for traffic admission. Legacy `/healthz` also checks readiness. A deliberate intake pause still allows recovery. Reserve five database connections per process plus migration and maintenance headroom. Coordinate throttling across processes before allowing replicas or overlapping revisions.
7. Build the frontend with `VITE_API_BASE_URL=/api/v1`. Route that prefix through the same origin to FastAPI before the static fallback. Disable caching and sensitive request logging across the proxy and origin. Verify that an unavailable API fails visibly. Repeat the browser checks through the proxy. Check the [remaining performance, phone and recovery gates](hosting-evaluation.md#how-to-choose) before any pilot.

If readiness fails, hold traffic and check database access, schema and mounted key versions. Restore the prior image only if it supports the current schema and lookup versions. Otherwise pause writes and rehearse recovery on a separate installation. Reconcile retirements and verify receipt replay before reopening. Never downgrade a populated database as an automatic rollback.
