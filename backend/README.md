# Local service checks (B03)

For the separate hosted images, see the [Phase 7.6 deployment rehearsal](../docs/technical/phase-7-6.md).

Run these commands from the repository root with Docker Compose v2.20 or newer and Linux containers. The first build downloads images and locked Python 3.12 packages. No credentials, environment file or partner settings are needed.

```sh
docker compose up --build --wait --wait-timeout 150
docker compose exec -T api alembic current --check-heads
docker compose exec -T api python -m mypy --cache-dir=/dev/null
docker compose exec -T api python -m pytest
```

Expect revision `0004_intake` at head and no mypy errors. The image contains a copy of the code. Rebuild it after editing the backend. The [mypy configuration](pyproject.toml) checks the service, migrations and tests in strict mode. The container runs as an unprivileged user, so the command disables cache writes in the application directory.

The [HTTP tests](tests/test_intake_http.py) submit fictional reports, discard a receipt, recover it and check private status. Run them only on an isolated disposable project. They temporarily pause intake, change the key policy and lock the reports table. The [receipt tests](tests/test_receipts.py) try to commit incomplete reports and race two connections. The [registry tests](tests/test_registry.py) preserve edition history and exercise competing mappings.

## Local intake and recovery

Inside the API container, use `POST /api/v1/reports` for submission and recovery and `GET /api/v1/reports/{receipt_id}` for private status. Follow the [offline protocol](../docs/technical/offline-protocol.md#processing-order). The local categories are `defect` and `location_mismatch`. The service stores the submitted reference without resolving a project or routing a report. Private status has an empty timeline until case events exist.

The prototype limits JSON bodies to 65,536 bytes. One worker accepts 12 parsed attempts per token in a fixed ten-second window with space for 1,024 tokens. A restart clears the counters. These local limits do not provide distributed abuse prevention.

On first startup, [local bootstrap](resolba/local_keys.py) creates two random keys in the separate `local-keys` volume and records their fingerprints in PostgreSQL. Version 1 starts active. Both versions participate in lookup. Keep this volume with the database across restarts. A missing or mismatched required key blocks intake and recovery. Restore the original keys and restart the API. Never commit the volume contents. This setup is for fictional data only.

## Rehearse a populated upgrade

Use a fresh disposable Compose project. The [upgrade check](tests/check_upgrade.py) stops if it finds an Alembic version table. It seeds a fictional mapping at revision 0002, forces a table collision in 0003 and verifies rollback. It then applies 0003 and checks policy locking with separate sessions.

```sh
docker compose -p resolba-upgrade build api
docker compose -p resolba-upgrade run --rm -T api python -m tests.check_upgrade
docker compose -p resolba-upgrade up --wait --wait-timeout 150
docker compose -p resolba-upgrade exec -T api python -m pytest
```

The rehearsal creates cluster-wide roles in the disposable database container. Use a separate cluster for each installation. Only remove the rehearsal volumes after confirming that the project contains no other work.

## What runs

Both containers use `network_mode: none`. PostgreSQL listens only on a shared Unix socket. FastAPI listens only on the API container's loopback interface. There is no published port, partner adapter or worker. Leave the frontend in simulator mode.

The database image initializes `resolba_local` and runs [init.sql](init.sql) once to create a non-superuser login. Alembic uses the local `postgres` role to upgrade an empty database or one with PostGIS already installed. The first revision leaves existing data in place. A downgrade preserves the extension because other objects may depend on it. Keep the draft [SQL baseline](../specs/schema.sql) in a separate disposable database.

The socket trusts local connections. Anyone with access to it can choose a database role. Keep this configuration confined to the two disposable containers and fictional data. It provides no production access control.

## Check failure and reset

To reproduce the CI failure check, point just the test process at a nonexistent socket.

```sh
docker compose exec -T -e PGPORT=1 api python -m pytest -q tests/test_service.py::test_database
```

Expect `test_database` to fail with `sqlalchemy.exc.OperationalError` and exit code 1. An unrelated failure does not count. The regular command above must still pass. For an outage check, stop the database with `docker compose stop db`. The API should return HTTP 503 with only `{"status":"unavailable"}`. Start the database again with `docker compose start db` and wait for HTTP 200 and `{"status":"ready"}`. Inspect the response inside the API container with this command.

```sh
docker compose exec -T api python -c "import http.client as h; c=h.HTTPConnection('127.0.0.1',8000,timeout=5); c.request('GET','/healthz'); r=c.getresponse(); print(r.status,r.read())"
```

Use `docker compose down` to stop and retain the database. **`docker compose down -v` deletes the local project's database and socket volumes.** For a clean reset or failed bootstrap, check that the project is disposable, remove its volumes and repeat the three startup commands. Use a unique Compose project name with `-p` on every command if you run multiple copies.

See the [Phase 7 work order](../docs/technical/phase-6-9.md#phase-7-work-order) for the remaining API and browser checks.

## Step 3 local verification

On 2 January 2027, a separate WSL Compose 5.8.1 project ran Python 3.12.16 and PostgreSQL 17.12 at Alembic revision `0001_postgis`. Mypy 1.20.2 checked six files and rejected a deliberate assignment error in a temporary file. The broken socket produced the expected connection error. During the outage, the API returned 503 with `Cache-Control: no-store`. All five tests passed on the first install, after restart and after a clean volume reset.
