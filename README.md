# AgriDirect

AgriDirect is a marketplace for Cameroon where verified farmers and cooperatives list their produce, and buyers contact them directly by WhatsApp or phone call. It is an installable web app (PWA) for phones and computers, in English and French, and it keeps working on weak networks.

The project has a **frontend** (Expo / React Native app, in `frontend/`) and a **backend** (Rust API with PostgreSQL, plus Keycloak for phone sign-in and MinIO for photos, in `backend/`). Everything runs in Docker containers.

## Run it

You need Docker with Compose.

```sh
git clone https://github.com/lele-maxwell/agridirect.git
cd agridirect
cp .env.example .env          # then replace every change-me with your own values
./scripts/stack.sh up         # build and start all containers
```

Then open:

| What | Where |
|---|---|
| App | <http://localhost:8080> |
| API | <http://localhost:3000/health> |
| Keycloak (sign-in) | <http://localhost:8180/auth> |
| MinIO (photos) | <http://localhost:9001> |

Sign-in codes are not sent by SMS in development: `./scripts/stack.sh codes` shows them.

Useful commands:

```sh
./scripts/stack.sh restart [service]   # restart all or some containers
./scripts/stack.sh rebuild [service]   # rebuild after a code change
./scripts/stack.sh logs -f [service]   # follow logs
./scripts/stack.sh down                # stop, keep the data
./scripts/stack.sh down -v             # stop and delete the data
./scripts/stack.sh reset               # delete the data and start fresh
./scripts/stack.sh --help              # everything else
```

## More

- [docs/](docs/README.md): product, design, architecture, CI/CD and deployment
- [AGENTS.md](AGENTS.md): rules for contributors
