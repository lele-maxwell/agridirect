#!/bin/sh
# Runs ON THE SERVER, started by .github/workflows/deploy.yml.
#   remote-deploy.sh <deploy-path> <version>
# Pulls the images of <version>, restarts what changed, then checks the API answers.
set -eu

dir="$1"
version="$2"
cd "$dir"

if [ ! -f .env ]; then
  echo "Missing $dir/.env. Copy .env.example there and fill it in first (docs/architecture/deployment.md)." >&2
  exit 1
fi

# A copy before anything changes. Code 78 = backups are not set up yet.
if docker compose ps --status running --services 2>/dev/null | grep -qx backup; then
  code=0
  docker compose exec -T backup backup </dev/null || code=$?
  if [ "$code" -ne 0 ] && [ "$code" -ne 78 ]; then
    echo "The backup before this release failed, so nothing was deployed." >&2
    exit 1
  fi
fi

# Remember the deployed version in .env, so a manual "docker compose up -d" keeps it.
if grep -q '^AGRIDIRECT_VERSION=' .env; then
  sed -i "s/^AGRIDIRECT_VERSION=.*/AGRIDIRECT_VERSION=$version/" .env
else
  echo "AGRIDIRECT_VERSION=$version" >> .env
fi

if [ -n "${GHCR_PULL_TOKEN:-}" ]; then
  echo "$GHCR_PULL_TOKEN" | docker login ghcr.io -u "$GHCR_USER" --password-stdin
fi

docker compose pull --quiet
docker compose up -d --remove-orphans
docker image prune -f >/dev/null

domain=$(grep '^AGRIDIRECT_DOMAIN=' .env | cut -d= -f2 | cut -d' ' -f1)
echo "Waiting for https://$domain/api/ready ..."
for _ in $(seq 1 40); do
  if curl -fsS "https://$domain/api/ready"; then echo; echo "Deployed $version."; exit 0; fi
  sleep 3
done
echo "The API did not become ready. Recent logs:" >&2
docker compose logs --tail 80 backend keycloak >&2
exit 1
