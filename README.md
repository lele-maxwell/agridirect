# AgriDirect

AgriDirect is a Cameroon-first marketplace where verified farmers and cooperatives list their produce and buyers reach them directly by WhatsApp or phone call. It is an installable web app (PWA) for phones and computers, in English and French, that keeps working on weak networks.

> Make agricultural trade more transparent, accessible and rewarding by helping farmers and cooperatives reach serious buyers, while helping buyers discover reliable produce and suppliers.

## What is in this repository

| Folder | What it holds |
|---|---|
| [`frontend/`](frontend/) | The app: Expo + React Native + TypeScript, exported to the web as the installable PWA (Play Store later from the same code). |
| [`backend/`](backend/) | The server: Rust (Axum + SQLx) on PostgreSQL. |
| [`backend/keycloak/`](backend/keycloak/) | Sign-in, part of the backend: Keycloak 26 image with our phone + one-time code extension and the `agridirect` realm. |
| [`deploy/`](deploy/) | Production Docker Compose file, Caddy (HTTPS), database and bucket set-up, deploy script. |
| [`docs/`](docs/) | Spec, product and design, architecture, CI/CD, deployment, roadmap. **Start here.** |
| [`scripts/`](scripts/) | `stack.sh` to start, stop and reset the containers; repository safety checks. |
| `compose.yaml` | Every part running on your computer for development. |

## Stack

| Part | Technology | Container |
|---|---|---|
| App (PWA) | Expo, React Native for Web, TypeScript, served by Caddy | `agridirect-frontend` |
| API | Rust, Axum, SQLx | `agridirect-backend` |
| Database | PostgreSQL 17 | `postgres` |
| Sign-in | Keycloak 26 + phone-OTP extension | `agridirect-keycloak` |
| Files | MinIO (community fork image, S3 API) | `minio` |
| HTTPS in production | Caddy | `proxy` |

All containers run with Docker Compose on one small VPS, each with a memory limit. Images are built by GitHub Actions and published to GitHub Container Registry; the server only pulls them.

## Run it on your computer

You need Docker with Compose.

```sh
git clone https://github.com/lele-maxwell/agridirect.git
cd agridirect
cp .env.example .env        # then replace every change-me
./scripts/stack.sh up       # builds and starts every container
```

Other things the start script does:

| Command | What it does |
|---|---|
| `./scripts/stack.sh up backend postgres` | Start only some containers |
| `./scripts/stack.sh restart keycloak` | Restart containers (all if none named) |
| `./scripts/stack.sh rebuild frontend` | Rebuild from your code and recreate |
| `./scripts/stack.sh down` | Stop everything, keep the data |
| `./scripts/stack.sh down -v` | Stop everything and delete the data volumes (asks first) |
| `./scripts/stack.sh reset` | Delete the data and start fresh (asks first; `-y` to skip) |
| `./scripts/stack.sh logs -f keycloak` | Follow a container's logs |
| `./scripts/stack.sh status` | Containers, state and memory use |
| `./scripts/stack.sh codes` | Latest sign-in codes (development only) |

Add `--prod` to use the production file (`deploy/compose.prod.yml`) on the server. `./scripts/stack.sh --help` lists everything.

| What | Where |
|---|---|
| App | <http://localhost:8080> |
| API | <http://localhost:3000/health> |
| Keycloak | <http://localhost:8180/auth> (admin console `/auth/admin`) |
| MinIO console | <http://localhost:9001> |

In development the one-time sign-in codes are not sent; read them with `./scripts/stack.sh codes`.

To work on one part without Docker, see that folder's `README.md` (`npm run web` in `frontend/`, `cargo run` in `backend/`).

## Checks and releases

Every pull request runs lint, format, tests and builds for the app, the API and the Keycloak extension, builds and scans the Docker images, starts the whole stack, and runs security checks. Each merge into `main` creates a release, pushes the images to ghcr.io and deploys to the server. Details: [docs/architecture/ci-cd.md](docs/architecture/ci-cd.md).

## Still open

- OTP channel (SMS gateway, Twilio or WhatsApp): `OTP_CHANNEL`
- Mobile Money provider: `MOMO_PROVIDER`
- Server size, 4 GB or 8 GB: memory limits in `.env.example`
- Domain: `AGRIDIRECT_DOMAIN`

## Where to start reading

1. [docs/README.md](docs/README.md): the index of all documents.
2. [docs/progress.md](docs/progress.md): what is done and what comes next.
3. [AGENTS.md](AGENTS.md): the rules every contributor (human or AI helper) follows.
