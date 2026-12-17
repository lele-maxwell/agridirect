# backend/ – the AgriDirect server

Rust: Axum (web framework) and SQLx (PostgreSQL). Sign-in is Keycloak, in [`keycloak/`](keycloak/) (its own image and Java extension); files are in MinIO through the S3 API.
For now it answers `GET /health` (process is up) and `GET /ready` (database reachable), and runs the migrations in `migrations/` at start. Both are also served under `/api/` for checks through the public proxy.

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
