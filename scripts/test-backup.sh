#!/usr/bin/env bash
# Proves that a backup can be restored (development and CI):
#   1. makes a copy of the running development stack
#   2. restores it into a separate, empty PostgreSQL and MinIO
#   3. compares every table and every file with the original
#   4. removes the separate set
# It only reads the development data. Run it with:  ./scripts/stack.sh backup-test
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

name=agridirect-restoretest
image=agridirect-dev-backup
dev_pg=agridirect-dev-postgres-1
out="$(mktemp -d)"
databases=(agridirect keycloak)

# The passwords, only for the containers below.
set -a
# shellcheck source=/dev/null
. ./.env
set +a

cleanup() {
  docker rm -f -v "$name-postgres" "$name-minio" >/dev/null 2>&1 || true
  docker volume rm "$name-work" >/dev/null 2>&1 || true
  docker network rm "$name" >/dev/null 2>&1 || true
  rm -rf "$out"
}
trap cleanup EXIT
cleanup; mkdir -p "$out"

# One line per table: name, number of rows, fingerprint of all its rows.
fingerprint() { # <postgres container> <database>
  docker exec -i "$1" psql -U postgres -d "$2" -At -v ON_ERROR_STOP=1 <<'SQL'
SELECT format('SELECT %L, count(*), md5(coalesce(string_agg(md5(t::text), '''' ORDER BY md5(t::text)), '''')) FROM %I.%I t;',
              schemaname || '.' || tablename, schemaname, tablename)
FROM pg_tables WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
  AND tablename <> 'jgroups_ping' -- Keycloak's sign of life, not in the backup
ORDER BY 1
\gexec
SELECT 'indexes', count(*) FROM pg_indexes WHERE schemaname NOT IN ('pg_catalog', 'information_schema');
SELECT 'rules', count(*) FROM pg_constraint c JOIN pg_namespace n ON n.oid = c.connamespace
WHERE n.nspname NOT IN ('pg_catalog', 'information_schema');
SQL
}

# Runs something in the backup container, next to the separate set or the development one.
tool() { # <network> <minio address> <postgres address> <command...>
  local net="$1" store="$2" pg="$3"; shift 3
  docker run --rm --network "$net" --user "$(id -u):$(id -g)" \
    -e PGHOST="$pg" -e MINIO_ADDRESS="$store" \
    -e AGRIDIRECT_DB_PASSWORD -e KEYCLOAK_DB_PASSWORD -e MINIO_ROOT_USER -e MINIO_ROOT_PASSWORD \
    -e RESTIC_REPOSITORY=/backups -e RESTIC_PASSWORD=development-only \
    -v "$PWD/backups:/backups:ro" -v "$name-work:/work" "$image" "$@"
}

# One line per file: fingerprint, kind, bucket and name.
# shellcheck disable=SC2016  # expanded inside the container
files='. /usr/local/lib/backup-lib.sh
for b in $BUCKETS; do
  mc find "store/$b" | sort | while read -r f; do
    echo "$(mc cat "$f" | md5sum | cut -c1-32) $(mc stat --json "$f" | grep -o "\"Content-Type\":\"[^\"]*\"") $f"
  done
done'

echo "== 1. Make a copy"
./scripts/stack.sh backup

echo "== 2. Restore it into a separate, empty set"
docker network create "$name" >/dev/null
docker run -d --name "$name-postgres" --network "$name" \
  -e POSTGRES_PASSWORD -e AGRIDIRECT_DB_PASSWORD -e KEYCLOAK_DB_PASSWORD \
  -v "$PWD/deploy/postgres/init-databases.sh:/docker-entrypoint-initdb.d/10-init-databases.sh:ro" \
  postgres:17.12-alpine >/dev/null
docker run -d --name "$name-minio" --network "$name" -e MINIO_ROOT_USER -e MINIO_ROOT_PASSWORD \
  pgsty/minio:RELEASE.2026-08-04T00-00-00Z server /data >/dev/null
for _ in $(seq 1 60); do
  # Over the network: the server that runs the first set-up listens only inside its container.
  tool "$name" "$name-minio:9000" "$name-postgres" sh -c \
    '. /usr/local/lib/backup-lib.sh; as_owner keycloak psql -c "" && mc ls store' >/dev/null 2>&1 && break
  sleep 1
done
tool "$name" "$name-minio:9000" "$name-postgres" restore

echo "== 3. Compare"
failed=false
for db in "${databases[@]}"; do
  fingerprint "$dev_pg" "$db" > "$out/$db.original"
  fingerprint "$name-postgres" "$db" > "$out/$db.restored"
  if [ -s "$out/$db.original" ] && diff "$out/$db.original" "$out/$db.restored"; then
    echo "same: database $db, $(grep -c '\.' "$out/$db.original") tables, $(awk -F'|' '/\./ {n += $2} END {print n}' "$out/$db.original") rows"
  else
    echo "DIFFERENT: database $db (if somebody used the app during the test, run it again)" >&2; failed=true
  fi
done
tool agridirect-dev_default minio:9000 postgres sh -c "$files" > "$out/files.original"
tool "$name" "$name-minio:9000" "$name-postgres" sh -c "$files" > "$out/files.restored"
if diff "$out/files.original" "$out/files.restored"; then
  echo "same: $(wc -l < "$out/files.original") files"
else
  echo "DIFFERENT: files" >&2; failed=true
fi

# Every photo a listing or shop names must be there.
docker exec -i "$name-postgres" psql -U postgres -d agridirect -At <<'SQL' > "$out/named"
SELECT 'store/listing-photos/' || object_key FROM listing_images
UNION ALL SELECT 'store/seller-media/' || photo_key FROM seller_profiles WHERE photo_key IS NOT NULL
UNION ALL SELECT 'store/private/' || certificate_key FROM cooperative_details WHERE certificate_key IS NOT NULL;
SQL
missing=0
while read -r key; do grep -qF -- "$key" "$out/files.restored" || { echo "missing: $key" >&2; missing=$((missing + 1)); }; done < "$out/named"
if [ "$missing" -eq 0 ]; then echo "found: all $(wc -l < "$out/named") files the database names"; else failed=true; fi

if tool "$name" "$name-minio:9000" "$name-postgres" restore >/dev/null 2>&1; then
  echo "WRONG: a restore over existing data was not refused" >&2; failed=true
else
  echo "refused: a second restore over the restored data"
fi

if $failed; then echo "THE BACKUP TEST FAILED" >&2; exit 1; fi
echo "The backup can be restored."
