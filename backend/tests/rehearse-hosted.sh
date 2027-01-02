#!/usr/bin/env bash
# Run from the repository root with the two hosted images already built.
set -euo pipefail
work=$(mktemp -d)
project=resolba-tls-${work##*.}
db=$project-db
api=$project-api
cleanup() {
    docker rm -fv "$api" "$db" >/dev/null 2>&1 || true
    docker network rm "$project" >/dev/null 2>&1 || true
    rm -rf -- "$work"
}
trap cleanup EXIT
image=$(docker compose config --images | grep '^postgis/postgis:')
docker network create --internal "$project" >/dev/null
mkdir -p "$work"/{api/keys,migrate}
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=db.example.invalid \
    -addext subjectAltName=DNS:db.example.invalid -keyout "$work/server.key" \
    -out "$work/api/ca.pem" 2>/dev/null
cp "$work/api/ca.pem" "$work/migrate/"
openssl rand -hex 32 > "$work/admin"
openssl rand -hex 32 > "$work/api/resolba_api"
openssl rand -hex 32 > "$work/migrate/resolba_migrator"
openssl rand 32 > "$work/api/keys/1"
# Only the two read-only mounts need to be readable by nobody inside the containers.
chmod -R a+rX "$work/api" "$work/migrate"
docker run -d --name "$db" --network "$project" --network-alias db.example.invalid --network-alias wrong.example.invalid \
    -v "$work/admin:/admin:ro" -e POSTGRES_PASSWORD_FILE=/admin -e POSTGRES_DB=trial "$image" >/dev/null
sql() { docker exec -i "$db" psql -X -v ON_ERROR_STOP=1 -U postgres -d trial "$@"; }
for _ in {1..60}; do
    if docker exec "$db" pg_isready -h 127.0.0.1 -U postgres -d trial >/dev/null; then break; fi
    sleep 1
done
docker cp "$work/server.key" "$db:/server.key"
docker cp "$work/api/ca.pem" "$db:/server.crt"
docker exec "$db" chown postgres /server.key
sql <<SQL
ALTER SYSTEM SET ssl_cert_file = '/server.crt';
ALTER SYSTEM SET ssl_key_file = '/server.key';
ALTER SYSTEM SET ssl = on;
SELECT pg_reload_conf();
CREATE ROLE resolba_api LOGIN PASSWORD '$(cat "$work/api/resolba_api")';
CREATE ROLE resolba_migrator LOGIN CREATEROLE PASSWORD '$(cat "$work/migrate/resolba_migrator")';
ALTER DATABASE trial OWNER TO resolba_migrator;
ALTER ROLE resolba_migrator SET createrole_self_grant = 'set';
SQL
settings=(--network "$project" -e RESOLBA_DB_HOST=db.example.invalid
    -e RESOLBA_ALLOWED_DB_HOST=db.example.invalid -e RESOLBA_DB_NAME=trial)
if docker run --rm --network "$project" -e RESOLBA_DB_HOST=wrong.example.invalid \
    -e RESOLBA_ALLOWED_DB_HOST=wrong.example.invalid -e RESOLBA_DB_NAME=trial \
    -v "$work/migrate:/run/secrets:ro" resolba-migrate >"$work/rejected" 2>&1; then
    echo "Migration accepted a certificate for a different host" >&2
    exit 1
fi
grep -q 'does not match host name' "$work/rejected"
docker run --rm "${settings[@]}" -v "$work/migrate:/run/secrets:ro" resolba-migrate
docker run -d --name "$api" "${settings[@]}" -e PORT=8181 \
    -v "$work/api:/run/secrets:ro" resolba-hosted >/dev/null
probe() {
    docker exec "$api" python -c '
import http.client, sys
c = http.client.HTTPConnection("127.0.0.1", 8181, timeout=5)
c.request("GET", sys.argv[1])
r = c.getresponse()
print(sys.argv[1], r.status)
assert r.status == int(sys.argv[2]) and r.getheader("Cache-Control") == "no-store"
' "$@"
}
for _ in {1..15}; do
    if probe /livez 200 2>/dev/null; then break; fi
    sleep 1
done
probe /readyz 503
digest=$(sha256sum "$work/api/keys/1" | cut -d' ' -f1)
sql <<SQL
BEGIN;
INSERT INTO restricted.intake_keys VALUES (1, decode('$digest', 'hex'));
INSERT INTO restricted.intake_policy (active_version, lookup_versions) VALUES (1, '{1}');
COMMIT;
SQL
probe /readyz 200
test "$(sql -Atc "SELECT count(*) FROM pg_stat_ssl JOIN pg_stat_activity USING (pid)
    WHERE usename='resolba_api' AND ssl")" -ge 1
docker stop "$db" >/dev/null
probe /readyz 503
probe /livez 200
