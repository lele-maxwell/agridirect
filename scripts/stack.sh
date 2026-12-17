#!/usr/bin/env bash
# Start, stop and reset the AgriDirect containers with one command.
#
#   ./scripts/stack.sh <command> [options] [service...]
#
# Commands
#   up              Start everything (or only the services named). Builds images when needed.
#   down            Stop and remove the containers. Data (database, photos) is kept.
#   restart         Restart running containers, without rebuilding.
#   rebuild         Rebuild images from the code, then recreate those containers.
#   reset           Stop everything AND delete all data volumes, then start fresh.
#   logs            Show logs (add -f to follow). Example: ./scripts/stack.sh logs -f keycloak
#   status          List containers with their state and memory use.
#   pull            Download newer images (production: the published release).
#   codes           Development only: show the latest sign-in codes from the Keycloak log.
#
# Options
#   -v, --volumes   With down: also delete the data volumes (database, photos). Asks first.
#   -f, --follow    With logs: keep following.
#   -y, --yes       Do not ask before deleting data.
#   --no-build      With up: do not build images, use what is there.
#   --prod          Use the production file deploy/compose.prod.yml instead of compose.yaml.
#   -h, --help      Show this help.
#
# Services: postgres, minio, keycloak, backend, frontend (and proxy in production).
# Examples
#   ./scripts/stack.sh up                      start everything
#   ./scripts/stack.sh up backend postgres     start only the backend and its database
#   ./scripts/stack.sh restart keycloak        restart one container
#   ./scripts/stack.sh rebuild frontend        rebuild the frontend after a change
#   ./scripts/stack.sh down -v                 stop and wipe all data
#   ./scripts/stack.sh reset -y                wipe and start again without asking
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"

usage() { sed -n '2,/^set -euo/p' "$0" | sed '$d' | sed 's/^# \{0,1\}//'; }

[ $# -ge 1 ] || { usage; exit 1; }
cmd="$1"; shift
case "$cmd" in -h|--help|help) usage; exit 0 ;; esac

volumes=false; follow=false; yes=false; build=true; prod=false; services=()
while [ $# -gt 0 ]; do
  case "$1" in
    -v|--volumes) volumes=true ;;
    -f|--follow)  follow=true ;;
    -y|--yes)     yes=true ;;
    --no-build)   build=false ;;
    --prod)       prod=true ;;
    -h|--help)    usage; exit 0 ;;
    -*)           echo "Unknown option: $1" >&2; exit 1 ;;
    *)            services+=("$1") ;;
  esac
  shift
done

if [ ! -f .env ]; then
  echo "No .env file. Create it first:  cp .env.example .env   (then replace every change-me)" >&2
  exit 1
fi

if $prod; then
  compose=(docker compose --env-file .env -f deploy/compose.prod.yml)
else
  compose=(docker compose -f compose.yaml)
fi

confirm_wipe() {
  $yes && return 0
  echo "This deletes ALL data volumes: database, Keycloak users, uploaded photos."
  read -r -p "Type 'delete' to continue: " answer
  [ "$answer" = "delete" ] || { echo "Cancelled."; exit 1; }
}

case "$cmd" in
  up)
    args=(up -d)
    if $build && ! $prod; then args+=(--build); fi
    "${compose[@]}" "${args[@]}" "${services[@]}"
    "${compose[@]}" ps
    ;;
  down)
    if $volumes; then confirm_wipe; "${compose[@]}" down -v --remove-orphans
    else "${compose[@]}" down --remove-orphans; fi
    ;;
  restart)
    "${compose[@]}" restart "${services[@]}"
    ;;
  rebuild)
    $prod && { echo "Images are never built on the server. Use: pull, then up." >&2; exit 1; }
    "${compose[@]}" build "${services[@]}"
    "${compose[@]}" up -d --force-recreate "${services[@]}"
    ;;
  reset)
    confirm_wipe
    "${compose[@]}" down -v --remove-orphans
    args=(up -d)
    if $build && ! $prod; then args+=(--build); fi
    "${compose[@]}" "${args[@]}"
    "${compose[@]}" ps
    ;;
  logs)
    if $follow; then "${compose[@]}" logs -f --tail 100 "${services[@]}"
    else "${compose[@]}" logs --tail 200 "${services[@]}"; fi
    ;;
  status|ps)
    "${compose[@]}" ps
    mapfile -t ids < <("${compose[@]}" ps -q)
    if [ ${#ids[@]} -gt 0 ]; then
      docker stats --no-stream --format 'table {{.Name}}\t{{.MemUsage}}\t{{.CPUPerc}}' "${ids[@]}"
    fi
    ;;
  pull)
    "${compose[@]}" pull "${services[@]}"
    ;;
  codes)
    $prod && { echo "Codes are only logged in development." >&2; exit 1; }
    "${compose[@]}" logs keycloak 2>/dev/null | grep 'one-time code' | tail -5 || echo "No codes yet."
    ;;
  *)
    echo "Unknown command: $cmd" >&2; usage; exit 1
    ;;
esac
