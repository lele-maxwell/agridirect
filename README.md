# AgriDirect

AgriDirect is a marketplace for Cameroon where verified farmers and cooperatives list their produce, and buyers contact them directly by WhatsApp or phone call. It is an installable web app (PWA) for phones and computers, in English and French, and it keeps working on weak networks.

The project has a **frontend** (Expo / React Native app, in `frontend/`) and a **backend** (Rust API with PostgreSQL, plus Keycloak for phone sign-in and MinIO for photos, in `backend/`). Everything runs in Docker containers.

## Run it

You need Docker with Compose.

```sh
git clone https://github.com/lele-maxwell/agridirect.git
cd agridirect
cp .env.example .env          # then replace every change-me with your own values
./scripts/stack.sh            # open the menu, type 1 to start everything
```

Then open:

| What | Where |
|---|---|
| App (built, as in production) | <http://localhost:8080> |
| App with hot reload (menu option `d`) | <http://localhost:8081> |
| API | <http://localhost:3000/health> |
| Keycloak (sign-in) | <http://localhost:8180/auth> |
| MinIO (photos) | <http://localhost:9001> |

While working on the app, start the hot-reload version: menu option `d` (or `./scripts/stack.sh dev`). Every saved change shows in the browser at once; the first start installs packages and takes a minute. Use port 8080 to check the real build (`rebuild frontend`).

Sign-in codes are not sent by SMS in development: menu option 8 (or `./scripts/stack.sh codes`) shows them.

Running `./scripts/stack.sh` with nothing after it opens a menu: type a number and press Enter (start, stop, restart, rebuild, status, logs, sign-in codes, reset, frontend hot reload). The same actions as direct commands, for scripts and CI:

```sh
./scripts/stack.sh restart [service]   # restart all or some containers
./scripts/stack.sh rebuild [service]   # rebuild after a code change
./scripts/stack.sh logs -f [service]   # follow logs
./scripts/stack.sh down                # stop, keep the data
./scripts/stack.sh down -v             # stop and delete the data
./scripts/stack.sh reset               # delete the data and start fresh
./scripts/stack.sh --help              # everything else
```

## Read more

Everything about the project is in [`docs/`](docs/README.md):

| Document | What it explains |
|---|---|
| [Original spec](docs/product/original-spec.md) | The founder's requirements brief, as written |
| [Product and design](docs/product/product-and-design.md) | Who uses AgriDirect, every flow and screen, the design guide |
| [Architecture](docs/architecture/architecture.md) | Stack, data model, API, sign-in, storage, offline, hosting and cost, build plan |
| [Deployment](docs/architecture/deployment.md) | The server, containers and memory limits, how to deploy |
| [CI/CD](docs/architecture/ci-cd.md) | Branches, checks, releases, secrets |
| [Decisions](docs/architecture/decisions/) | Why each big technical choice was made |
| [Progress](docs/progress.md) | What is done and what comes next |
| [AGENTS.md](AGENTS.md) | Rules for everyone who works on the code |
