#!/bin/sh
# Puts a copy back:  restore [copy]     (default: the newest; see them with "restic snapshots")
# Works only into empty databases and buckets: it never writes over data.
# The API and Keycloak must not have been started yet (docs/architecture/backup-and-restore.md).
set -eu
# shellcheck source=/dev/null
. /usr/local/lib/backup-lib.sh

copy="${1:-latest}"
is_set_up || { echo "Set BACKUP_REPOSITORY and BACKUP_PASSWORD in .env first." >&2; exit 2; }

for db in $DATABASES; do
  tables=$(as_owner "$db" psql -v ON_ERROR_STOP=1 -At -c \
    "SELECT count(*) FROM pg_tables WHERE schemaname NOT IN ('pg_catalog', 'information_schema')")
  [ "$tables" -eq 0 ] || { echo "Stopped: the database $db is not empty. Nothing was changed." >&2; exit 1; }
done
for bucket in $BUCKETS; do
  mc mb --quiet --ignore-existing "store/$bucket" >/dev/null
  files=$(mc ls --recursive "store/$bucket")
  [ -z "$files" ] || { echo "Stopped: the bucket $bucket is not empty. Nothing was changed." >&2; exit 1; }
done

out=/work/restore
trap 'rm -rf "$out"' EXIT
rm -rf "$out"
mkdir -p "$out"
chmod 700 "$out"
say "getting and unlocking the copy: $copy"
restic restore --quiet --no-lock --host agridirect "$copy:/work/data" --target "$out"

for db in $DATABASES; do
  say "database $db"
  as_owner "$db" pg_restore --exit-on-error --single-transaction --no-owner --no-acl \
    --dbname="$db" "$out/db/$db.dump"
done
for bucket in $BUCKETS; do
  say "files $bucket"
  mc mirror --quiet "$out/files/$bucket" "store/$bucket" >/dev/null
done
say "restore done"
