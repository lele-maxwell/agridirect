#!/usr/bin/env bash
# Start, stop and reset the AgriDirect containers.
#
#   ./scripts/stack.sh                          open the menu: pick a number, no commands to type
#   ./scripts/stack.sh <command> [options] [service...]   direct use (for scripts and CI)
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
#   dev             Development only: start the frontend with hot reload on http://localhost:8081.
#   backup          Make an encrypted copy of the databases and files now (development: in ./backups).
#   backup-test     Development only: make a copy, restore it into a separate empty set, compare.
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
# Services: postgres, minio, keycloak, backend, frontend, frontend-dev (hot reload), and proxy in production.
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

volumes=false; follow=false; yes=false; build=true; prod=false; services=()
interactive=false; cmd=""

if [ $# -eq 0 ]; then
  [ -t 0 ] || { usage; exit 1; }   # no terminal to ask in: show help
  interactive=true
else
  cmd="$1"; shift
  case "$cmd" in -h|--help|help) usage; exit 0 ;; esac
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
fi

if [ ! -f .env ]; then
  echo "No .env file. Create it first:  cp .env.example .env   (then replace every change-me)" >&2
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is not installed." >&2; exit 1
fi
if ! docker compose version >/dev/null 2>&1; then
  echo "Docker Compose is missing. On Ubuntu: sudo apt install docker-compose-v2" >&2; exit 1
fi
if ! docker info >/dev/null 2>&1; then
  echo "Cannot talk to Docker. Is it running, and is your user in the docker group?" >&2
  echo "  sudo usermod -aG docker \$USER   (then log out and back in)" >&2
  exit 1
fi

# What "up" starts when no service is named. frontend-dev is left out: it has its own command.
default_services=(postgres minio keycloak backend frontend)

set_compose() {
  if $prod; then
    compose=(docker compose --env-file .env -f deploy/compose.prod.yml)
  else
    # --profile: down, logs and status also see the hot-reload frontend and the backup
    compose=(docker compose -f compose.yaml --profile dev --profile backup)
  fi
}
set_compose

confirm_wipe() {
  $yes && return 0
  echo "This deletes ALL data volumes: database, Keycloak users, uploaded photos."
  read -r -p "Type 'delete' to continue: " answer
  [ "$answer" = "delete" ] || { echo "Cancelled."; exit 1; }
}

run_command() {
  case "$cmd" in
    up)
      args=(up -d)
      if $build && ! $prod; then args+=(--build); fi
      if ! $prod && [ ${#services[@]} -eq 0 ]; then services=("${default_services[@]}"); fi
      "${compose[@]}" "${args[@]}" "${services[@]}"
      "${compose[@]}" ps
      ;;
    dev)
      $prod && { echo "Hot reload is for development only." >&2; exit 1; }
      export DEV_UID="${DEV_UID:-$(id -u)}" DEV_GID="${DEV_GID:-$(id -g)}"
      "${compose[@]}" up -d frontend-dev
      echo "Frontend with hot reload: http://localhost:8081  (first start installs packages: give it a minute)"
      echo "Watch it start:  ./scripts/stack.sh logs -f frontend-dev"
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
      if $prod; then "${compose[@]}" "${args[@]}"; else "${compose[@]}" "${args[@]}" "${default_services[@]}"; fi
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
    backup)
      if $prod; then "${compose[@]}" exec backup backup
      else
        mkdir -p backups   # made here, so it belongs to you and not to root
        export DEV_UID="${DEV_UID:-$(id -u)}" DEV_GID="${DEV_GID:-$(id -g)}"
        "${compose[@]}" run --rm --build backup
      fi
      ;;
    backup-test)
      $prod && { echo "The test is for development only." >&2; exit 1; }
      ./scripts/test-backup.sh
      ;;
    codes)
      $prod && { echo "Codes are only logged in development." >&2; exit 1; }
      "${compose[@]}" logs keycloak 2>/dev/null | grep 'one-time code' | tail -5 || echo "No codes yet."
      ;;
    *)
      echo "Unknown command: $cmd" >&2; usage; exit 1
      ;;
  esac
}

# --- Menu (used when the script is started with no arguments) ---------------

known_services=(postgres minio keycloak backend frontend frontend-dev)

# Ask which service(s): Enter = all. Fills the "services" array.
choose_services() {
  services=()
  echo
  echo "  0) All of them"
  local i=1
  for name in "${known_services[@]}"; do echo "  $i) $name"; i=$((i + 1)); done
  read -r -p "Which? Numbers separated by spaces [Enter = all]: " picks
  for n in $picks; do
    if [ "$n" = "0" ]; then services=(); return 0; fi
    if [[ "$n" =~ ^[0-9]+$ ]] && [ "$n" -ge 1 ] && [ "$n" -le "${#known_services[@]}" ]; then
      services+=("${known_services[$((n - 1))]}")
    else
      echo "Ignoring '$n'."
    fi
  done
}

show_menu() {
  local mode="development"; $prod && mode="production"
  echo
  echo "AgriDirect containers  ($mode)"
  echo "-------------------------------------"
  echo "  1) Start everything"
  echo "  2) Start some services"
  echo "  3) Stop (keep the data)"
  echo "  4) Restart"
  echo "  5) Rebuild after a code change"
  echo "  6) Show status"
  echo "  7) Show logs"
  echo "  8) Show sign-in codes (development)"
  echo "  b) Make a backup now"
  echo "  t) Test the backup: restore it apart and compare (development)"
  echo "  9) Delete all data and start fresh"
  echo "  d) Frontend with hot reload (development)"
  echo "  p) Switch development / production"
  echo "  q) Quit"
}

menu() {
  local choice
  while true; do
    show_menu
    read -r -p "Choose: " choice
    volumes=false; follow=false; yes=false; build=true; services=(); cmd=""
    case "$choice" in
      1) cmd=up ;;
      2) cmd=up; choose_services ;;
      3) cmd=down ;;
      4) cmd=restart; choose_services ;;
      5) cmd=rebuild; choose_services ;;
      6) cmd=status ;;
      7) cmd=logs; choose_services
         read -r -p "Keep following new lines? Ctrl+C stops. [y/N]: " f
         [[ "$f" =~ ^[Yy] ]] && follow=true ;;
      8) cmd=codes ;;
      9) cmd=reset ;;
      b|B) cmd=backup ;;
      t|T) cmd=backup-test ;;
      d|D) cmd=dev ;;
      p|P) if $prod; then prod=false; else prod=true; fi; set_compose; continue ;;
      q|Q|0) echo "Bye."; return 0 ;;
      *) echo "Please type one of the numbers above."; continue ;;
    esac
    # Run in a subshell so a cancelled or failed action returns to the menu.
    (run_command) || echo "(that did not finish: see the message above)"
    read -r -p "Press Enter to go back to the menu..." _
  done
}

if $interactive; then menu; else run_command; fi
