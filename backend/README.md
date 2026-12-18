# backend/ – the AgriDirect server

Rust: Axum (web framework) and SQLx (PostgreSQL). Sign-in is Keycloak, in [`keycloak/`](keycloak/) (its own image and Java extension); files are in MinIO through the S3 API.
It answers `GET /health` (process is up) and `GET /ready` (database reachable), runs the migrations in `migrations/` at start, keeps each device's sign-in behind an HttpOnly cookie (`POST /api/v1/auth/session`, `/auth/refresh`, `/auth/logout`; needs `DEVICE_TOKEN_KEY`), checks Keycloak sign-in tokens (`GET /api/v1/me` returns the signed-in person; `POST` and `PUT /api/v1/me/registration` register a seller (a cooperative also sends its papers) and let a waiting one fix their details; `/api/v1/me/photo…` and `/api/v1/me/certificate…` send a profile photo and a cooperative's private certificate through a signed form, and `GET /api/v1/admin/sellers/{id}/certificate` gives an admin a 5-minute link; `/api/v1/me/listings…` is a seller's own produce, with photos sent straight to storage through a signed form; `POST /api/v1/contact-requests` logs a buyer's Call or WhatsApp tap and answers with the seller's number, `GET /api/v1/me/requests` is a seller's log; `/api/v1/admin/sellers…`, `/api/v1/admin/listings…`, `/api/v1/admin/overview`, `/api/v1/admin/stale-listings`, `/api/v1/admin/listings/{id}/remind`, `/api/v1/admin/users…`, `/api/v1/admin/reports…` (buyer reports sent with `POST /api/v1/reports`), `/api/v1/admin/activity` and `/api/v1/admin/requests` are the admins' queues, lists and logs), and serves the public, read-only listing routes under `/api/v1` (`GET /listings`, `/listings/{id}`, `/sellers/{id}`, `/sellers/{id}/listings`; see `docs/features/demo-data-and-public-api.md`). Health checks are also served under `/api/` for checks through the public proxy.

**Demo data:** with `SEED_DEMO_DATA=true` (set in the development `compose.yaml`, never in production) the API loads 4 fictional sellers and 8 listings from `seed/demo.sql` at start. Loading it again adds no duplicates and renews the listing dates.

**Sign-in settings:** `KEYCLOAK_ISSUER_URL` (where the API fetches Keycloak's keys, inside Docker), `KEYCLOAK_TOKEN_ISSUER` (the address written in tokens) and `KEYCLOAK_CLIENT_ID` (default `agridirect-frontend`). Without `KEYCLOAK_ISSUER_URL` every signed-in route answers 401.

**Other development setting:** `CORS_ALLOW_ORIGINS` (comma-separated) lets the app, served on another port, read the public API. Leave it empty in production.

## Commands

```sh
cargo run             # start on http://localhost:3000 (PORT to change it)
                      # without DATABASE_URL it starts with no database: only /health works
cargo fmt             # format
cargo clippy --all-targets -- -D warnings
cargo test
```

With the database from the development stack:

```sh
docker compose up -d postgres            # from the repository root
DATABASE_URL=postgres://agridirect:<AGRIDIRECT_DB_PASSWORD>@localhost:5432/agridirect cargo run
```

Rust version: see `rust-toolchain.toml`. Dependency rules for the security check: `deny.toml`.

## Folders

```text
backend/
├── src/
│   ├── main.rs        starts the server, runs migrations
│   ├── config.rs      reads settings from environment variables
│   ├── state.rs       what every handler can reach (database pool)
│   ├── routes/        which URL goes to which handler
│   ├── handlers/      thin: check input, call a service, return a response
│   ├── services/      the real work (listing rules, quotas, requests, reminders)
│   ├── repositories/  all SQL lives here, nowhere else
│   ├── models/        data shapes (database rows, requests, responses)
│   └── auth/          checks the Keycloak token, reads user and role
├── migrations/        numbered SQL files that build the database
├── seed/              demo.sql: fictional demo sellers and listings (development only)
├── tests/
└── keycloak/          sign-in service: Keycloak image, phone-OTP extension, realm (own README)
```

## Rules for this folder

- Order of layers: route → handler → service → repository → database. Never skip one.
- Functions that can fail return a `Result`. No `unwrap()` outside tests.
- Error messages sent to people never show internal details; they carry a `message_key` the app translates.
- Settings come from environment variables only (see `../.env.example`).
- Offline retries must not create duplicates: write endpoints take an idempotency key.
- Before "done": `cargo fmt`, `cargo clippy` and `cargo test` pass.
