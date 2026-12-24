#!/bin/sh
# Makes one encrypted copy of both databases and all files, then drops copies older than 30 days.
# Exit code 78: not set up yet.
set -eu
# shellcheck source=/dev/null
. /usr/local/lib/backup-lib.sh

if ! is_set_up; then
  say "BACKUPS ARE OFF: set BACKUP_REPOSITORY and BACKUP_PASSWORD in .env" >&2
  exit 78
fi

# One at a time (the nightly one and the one before a release share /work).
exec 9>/work/lock
flock -n 9 || { say "another backup is running" >&2; exit 1; }

data=/work/data
trap 'rm -rf "$data/db"' EXIT # the dumps are not encrypted: never leave them behind
rm -rf "$data/db"
mkdir -p "$data/db" "$data/files"
chmod 700 "$data"

# Only exit code 10 means "nothing there yet"; anything else (no network, wrong key) must stop us.
code=0
restic cat config >/dev/null 2>/work/error || code=$?
if [ "$code" -eq 10 ]; then
  say "no copies here yet: preparing the storage"
  restic init
elif [ "$code" -ne 0 ]; then
  cat /work/error >&2
  exit 1
fi

# Databases first, so every photo they name is still there when the files are copied.
# Not compressed: restic compresses, and finds what did not change since yesterday.
for db in $DATABASES; do
  say "database $db"
  # jgroups_ping is Keycloak's sign of life while it runs: a restored one would only confuse it.
  as_owner "$db" pg_dump --format=custom --compress=0 --no-owner --no-acl \
    --exclude-table-data='public.jgroups_ping' --file="$data/db/$db.dump"
done
for bucket in $BUCKETS; do
  say "files $bucket"
  mkdir -p "$data/files/$bucket"
  mc mirror --quiet --overwrite --remove "store/$bucket" "$data/files/$bucket" >/dev/null
done

say "encrypting and sending"
restic backup --quiet --host agridirect "$data"
restic forget --quiet --host agridirect --group-by host --keep-within 30d --prune
restic check --quiet
say "backup done"
restic snapshots --host agridirect --latest 1 --compact
