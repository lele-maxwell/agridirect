#!/bin/sh
# Runs "backup" every night at BACKUP_TIME (Cameroon time) and tells BACKUP_PING_URL how it went.
set -eu
# shellcheck source=/dev/null
. /usr/local/lib/backup-lib.sh

at="${BACKUP_TIME:-02:00}"
trap 'exit 0' TERM INT

# In the background, so "docker stop" does not have to wait.
pause() { sleep "$1" & wait $!; }

tell() {
  [ -n "${BACKUP_PING_URL:-}" ] || return 0
  wget -q -T 20 -O /dev/null "$BACKUP_PING_URL$1" || say "could not reach BACKUP_PING_URL" >&2
}

until_next() {
  now=$(date +%s)
  next=$(date -d "$(date +%Y-%m-%d) $at" +%s)
  [ "$next" -gt "$now" ] || next=$((next + 86400))
  echo $((next - now))
}

is_set_up || say "BACKUPS ARE OFF: set BACKUP_REPOSITORY and BACKUP_PASSWORD in .env" >&2
say "next backup at $at"
while true; do
  wait_for=$(until_next)
  pause "$wait_for"
  for try in 1 2 3; do
    code=0
    backup || code=$?
    case "$code" in 0 | 78) break ;; esac # done, or not set up
    say "BACKUP FAILED (try $try of 3)" >&2
    [ "$try" -eq 3 ] || pause 600
  done
  case "$code" in
    0) tell "" ;;
    *) tell "/fail" ;;
  esac
done
