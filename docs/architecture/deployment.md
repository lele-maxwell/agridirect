# Deployment

All of AgriDirect runs as Docker containers on one small VPS, started by `deploy/compose.prod.yml`. Images are built in GitHub Actions and pulled from ghcr.io: **nothing is compiled on the server** (compiling Rust or Keycloak needs more memory than the server has).

## The server (open decision: 4 GB or 8 GB)

| Option | Size | Price | Notes |
|---|---|---|---|
| Contabo Storage VPS 10 | 2 vCPU, 4 GB RAM, 300 GB | about 5.76 EUR/month (24-month term) | Fits a pilot, but tight. The default memory limits are for this size. |
| Contabo Storage VPS 20 | 3 vCPU, 8 GB RAM, 400 GB | about 7.06 EUR/month (24-month term) | Removes the tight fit; raise the limits in `.env`. |

Prices as checked on 2026-12-17 (see architecture.md). Add a 2 GB swap file either way.

## Containers and memory limits

| Container | Image | Exposed | Limit on 4 GB | Suggested on 8 GB |
|---|---|---|---|---|
| `proxy` | `caddy:2.11.9-alpine` | 80, 443 | 128 MB | 128 MB |
| `frontend` | `agridirect-frontend` | internal | 64 MB | 64 MB |
| `backend` | `agridirect-backend` | internal | 256 MB | 512 MB |
| `keycloak` | `agridirect-keycloak` | 127.0.0.1:8180 (SSH tunnel) | 1,100 MB | 2,048 MB |
| `postgres` | `postgres:17.12-alpine` | internal | 768 MB (`shared_buffers` 192 MB) | 1,536 MB (384 MB) |
| `minio` | `pgsty/minio` (pinned) | internal | 512 MB | 1,024 MB |
| `backup` | `agridirect-backup` | none | 256 MB (at night, about 60 MB seen) | 256 MB |

Limits are read from `.env` (`KEYCLOAK_MEM_LIMIT`, `POSTGRES_MEM_LIMIT`, ...), with the 4 GB values as defaults. Keycloak's Java heap follows its limit (65%).

Routing by Caddy (`deploy/Caddyfile`): `/` → frontend, `/api/*` → backend, `/auth/*` → Keycloak (admin console blocked), `/media/*` → public MinIO buckets. Caddy gets the HTTPS certificate from Let's Encrypt.

## First-time server set-up

1. Rent the server (Ubuntu 24.04 LTS), point the domain's A record to it.
2. Install Docker Engine with the Compose plugin; add a 2 GB swap file; allow only ports 22, 80 and 443 in the firewall.
3. Create a deploy user in the `docker` group and a deploy-only SSH key pair. Put the public key in that user's `~/.ssh/authorized_keys`.
4. `sudo mkdir -p /opt/agridirect && sudo chown deploy: /opt/agridirect`.
5. Copy `.env.example` to `/opt/agridirect/.env` and fill it in: strong passwords (letters and digits), `AGRIDIRECT_DOMAIN`, `ACME_EMAIL`, and the memory limits if the server has 8 GB.
6. In GitHub, add the secrets and variables listed in [ci-cd.md](ci-cd.md#secrets-and-variables-names-only), then set `DEPLOY_ENABLED` to `true`.
7. Run Actions → Deploy → Run workflow (empty version = latest release).

## How a deploy works

1. A merge into `main` runs Publish: new version, four images on ghcr.io.
2. Deploy starts by itself when Publish succeeds. It copies `compose.prod.yml` (as `compose.yml`), the Caddyfile and the set-up scripts to `DEPLOY_PATH`.
3. On the server, `remote-deploy.sh` first makes a backup (if set up; when it fails nothing is deployed), then writes the version into `.env`, runs `docker compose pull` and `docker compose up -d`, and waits for `https://<domain>/api/ready`.
4. To roll back: Actions → Deploy → Run workflow with the previous version.

## Keycloak admin console

It is not on the internet. Open it through an SSH tunnel:

```sh
ssh -L 8180:127.0.0.1:8180 deploy@<server>
# then open http://localhost:8180/auth/admin
```

## Still to do

- Backups: the container is ready; it needs the outside storage and the warning service ([backup-and-restore.md](backup-and-restore.md)).
- Monitoring (an external uptime checker on the 4 GB plan).
- The OTP channel: until `OTP_CHANNEL=sms` and the `SMS_*` provider settings are set, phone sign-in shows an error in production; everything else works.
