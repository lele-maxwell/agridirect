# Branches, checks, CI and CD

The workflows follow the ones in the penka repository, extended with the Keycloak extension, the whole-stack start check and the SSH deploy.

## How a change reaches users

```mermaid
flowchart LR
  F[feat/... branch] -->|pull request, all CI green| D[develop]
  D -->|pull request, all CI green| M[main]
  M -->|publish.yml| R[Release vX.Y.Z + images on ghcr.io]
  R -->|deploy.yml over SSH| S[VPS]
```

- Work happens on a short branch (`feat/...`, `fix/...`, `docs/...`, `chore/...`) cut from `develop`.
- Every pull request to `develop` or `main` runs the CI checks. Merge only when they are green.
- `main` only receives `develop` through a pull request. Each merge into `main` is a release and a deploy.
- Pushes to `develop` and `main` run the checks too, so the branch status is always visible.

## Workflow files

| File | When | What it does |
|---|---|---|
| `ci-backend.yml` | `backend/` changes | Format, Clippy, tests; starts the API against a real PostgreSQL to run the migrations and check `/ready`; release build. |
| `ci-frontend.yml` | `frontend/` changes | ESLint and Prettier, TypeScript, Jest with coverage, then the PWA build (checks `index.html` and `manifest.json`). |
| `ci-keycloak.yml` | `backend/keycloak/` changes | Builds and tests the phone-OTP extension with Maven; checks the realm file is valid JSON and holds no real client secret. |
| `ci-docker.yml` | Image, Compose or Caddy changes | Builds the four images, starts the app and API images and checks they answer, scans them with Trivy (Keycloak scan reports only); validates both Compose files and the Caddyfile; starts the whole stack with `docker compose up` and checks the API, app, Keycloak realm and MinIO answer, then makes a backup and restores it into a separate empty set. Never pushes. |
| `ci-docs.yml` | Markdown changes | Markdown lint (`.markdownlint-cli2.yaml`), links between repository files. |
| `ci-security.yml` | Every pull request and push; nightly | Files and commits (`scripts/check-repo.sh`), secret scan (gitleaks), npm audit, cargo-deny. Nightly at 03:00 Cameroon time it scans the published `latest` images; results go to the Security tab. |
| `publish.yml` | Push to `main` | Builds and scans the images; next version from the commit titles, git tag and GitHub Release; pushes the four images to ghcr.io with an SBOM and signed provenance. |
| `deploy.yml` | After a successful Publish, or by hand | Copies the Compose files to the VPS over SSH, pulls that version's images, restarts, waits for `https://<domain>/api/ready`. Off until `DEPLOY_ENABLED` is `true`. |

## Versions

Commit titles decide the next version (Semantic Versioning):

| Commits since the last release | Example |
|---|---|
| only `fix:`, `chore:`, `docs:` ... | 0.1.0 → 0.1.1 |
| at least one `feat:` | 0.1.0 → 0.2.0 |
| `feat!:` or `BREAKING CHANGE` | 0.2.0 → 1.0.0 |

## Images

| Image | Built from | Inside | Port |
|---|---|---|---|
| `ghcr.io/lele-maxwell/agridirect-frontend` | `frontend/Dockerfile` | Caddy serving the PWA files, non-root | 8080 |
| `ghcr.io/lele-maxwell/agridirect-backend` | `backend/Dockerfile` | The Rust server as one static binary in a distroless image, non-root | 3000 |
| `ghcr.io/lele-maxwell/agridirect-keycloak` | `backend/keycloak/Dockerfile` | Keycloak 26, optimized build, with the phone-OTP extension and realm file | 8080 |

Tags: `X.Y.Z`, `X.Y`, `latest`, `sha-<commit>`. The four images of one release share the version. PostgreSQL, MinIO and Caddy use their upstream images, pinned in the Compose files.

Base images are pinned to exact versions. The last stage of the app image installs the newest Alpine security fixes and is never taken from the build cache. `overrides` in `frontend/package.json` holds fixed versions of libraries whose parent has no fixed release yet (now `css-select`, for `react-native-svg`); remove an entry once the parent has caught up. Vulnerabilities we checked and accept go in `.trivyignore`, one per line, with a reason and a review date.

## Secrets and variables (names only)

Set them in GitHub: Settings → Secrets and variables → Actions. The `production` environment can hold them instead and can require an approval before each deploy.

| Name | Kind | What |
|---|---|---|
| `VPS_HOST` | secret | Server address |
| `VPS_USER` | secret | SSH user on the server, in the `docker` group |
| `VPS_SSH_KEY` | secret | Private key of a deploy-only SSH key pair |
| `VPS_KNOWN_HOSTS` | secret | Output of `ssh-keyscan -p <port> <host>` |
| `VPS_SSH_PORT` | secret, optional | Default 22 |
| `GHCR_PULL_TOKEN` | secret, optional | Token with `read:packages`, only if the ghcr.io packages are private |
| `DEPLOY_ENABLED` | variable | `true` to switch deploys on |
| `DEPLOY_PATH` | variable, optional | Folder on the server, default `/opt/agridirect` |

Application secrets (database, Keycloak, MinIO passwords) never go to GitHub: they live only in `.env` on the server.

## The files and commits check

`scripts/check-repo.sh` blocks PDFs and Office documents, `.env` and key files, files over 1 MB, commits authored by an AI identity or carrying AI attribution lines, and commit titles that are not Conventional Commits. Run it before pushing:

```sh
./scripts/check-repo.sh origin/develop
```

## Updates

Dependabot (`.github/dependabot.yml`) is kept quiet: once a month it opens at most one grouped pull request per area (GitHub Actions, frontend npm, backend cargo, Keycloak Maven, Dockerfile images, Compose images) against `develop`, never for major versions. Security alerts and security updates (Settings → Code security) are separate and can stay on. Note: Dependabot reads this file from `main`, so the new settings apply after the next release.

## Suggested GitHub settings

- Protect `main` and `develop`: pull request required, checks must pass, no force push.
- After the first release, check the four packages under the profile's Packages tab are public (or set `GHCR_PULL_TOKEN`).
