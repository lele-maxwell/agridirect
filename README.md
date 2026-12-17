# AgriDirect

AgriDirect is a Cameroon-first marketplace where verified farmers and cooperatives list their produce and buyers reach them directly by WhatsApp or phone call. It is an installable web app (PWA) for phones and computers, in English and French, that keeps working on weak networks.

> Make agricultural trade more transparent, accessible and rewarding by helping farmers and cooperatives reach serious buyers, while helping buyers discover reliable produce and suppliers.

## What is in this repository

| Folder | What it holds |
|---|---|
| [`app/`](app/) | The app: Expo + React Native + TypeScript, exported to the web as the installable PWA (Play Store later from the same code). |
| [`api/`](api/) | The server: Rust (Axum + SQLx) on PostgreSQL. |
| [`keycloak/`](keycloak/) | Sign-in: Keycloak 26 image with our phone + one-time code extension and the `agridirect` realm. |
| [`deploy/`](deploy/) | Production Docker Compose file, Caddy (HTTPS), database and bucket set-up, deploy script. |
| [`docs/`](docs/) | Spec, product and design, architecture, CI/CD, deployment, roadmap. **Start here.** |
| [`scripts/`](scripts/) | Repository safety checks. |
| `compose.yaml` | Every part running on your computer for development. |

## Stack

| Part | Technology | Container |
|---|---|---|
| App (PWA) | Expo, React Native for Web, TypeScript, served by Caddy | `agridirect-app` |
| API | Rust, Axum, SQLx | `agridirect-api` |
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
docker compose up --build
```

| What | Where |
|---|---|
| App | <http://localhost:8080> |
| API | <http://localhost:3000/health> |
| Keycloak | <http://localhost:8180/auth> (admin console `/auth/admin`) |
| MinIO console | <http://localhost:9001> |

In development the one-time sign-in codes are not sent; read them with `docker compose logs -f keycloak`.

To work on one part without Docker, see that folder's `README.md` (`npm run web` in `app/`, `cargo run` in `api/`).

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
