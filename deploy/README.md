# deploy/ – production

| File | What it is |
|---|---|
| `compose.prod.yml` | All containers for the VPS, pulled from ghcr.io, with memory limits. Copied to the server as `compose.yml`. |
| `Caddyfile` | HTTPS and routing: `/` app, `/api` API, `/auth` Keycloak (admin console blocked), `/media` public photo buckets. |
| `postgres/init-databases.sh` | Creates the `agridirect` and `keycloak` databases and users the first time. |
| `minio/init-buckets.sh` | Creates the `listing-photos`, `seller-media` and `private` buckets. |
| `backup/` | The `backup` image: nightly encrypted copies of the databases and files, and `restore` ([guide](../docs/architecture/backup-and-restore.md)). |
| `remote-deploy.sh` | Run on the server by the Deploy workflow: pull, restart, check `/api/ready`. |

How to prepare the server and how a deploy works: [docs/architecture/deployment.md](../docs/architecture/deployment.md).
