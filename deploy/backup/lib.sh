# shellcheck shell=sh
# Shared by backup, restore and schedule.

# shellcheck disable=SC2034  # used by the scripts that load this file
# The databases (each has a user with the same name) and the MinIO buckets.
DATABASES="agridirect keycloak"
# shellcheck disable=SC2034
BUCKETS="listing-photos seller-media private"

say() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*"; }

# Is there a place to keep the copies, and a key to lock them with?
is_set_up() { [ -n "${RESTIC_REPOSITORY:-}" ] && [ -n "${RESTIC_PASSWORD:-}" ]; }

# Runs a PostgreSQL command as the owner of a database: as_owner <database> <command...>
as_owner() {
  db="$1"; shift
  case "$db" in
    agridirect) pass="$AGRIDIRECT_DB_PASSWORD" ;;
    keycloak) pass="$KEYCLOAK_DB_PASSWORD" ;;
    *) echo "unknown database $db" >&2; return 1 ;;
  esac
  PGPASSWORD="$pass" PGUSER="$db" PGDATABASE="$db" "$@"
}

# Lets mc use the name "store" for our MinIO, without writing the password to a file.
export MC_HOST_store="http://${MINIO_ROOT_USER}:${MINIO_ROOT_PASSWORD}@${MINIO_ADDRESS:-minio:9000}"
