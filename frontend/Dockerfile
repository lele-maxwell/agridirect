# agridirect-frontend: the PWA, built with Node, served by Caddy.
# Base images are pinned to exact versions; Dependabot proposes updates.

# 1. Build the web files.
FROM node:22.23.5-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG VERSION=dev
ENV EXPO_PUBLIC_VERSION=$VERSION
# Where the app finds the API. Empty = the same address (production, behind the proxy).
ARG EXPO_PUBLIC_API_URL=
ENV EXPO_PUBLIC_API_URL=$EXPO_PUBLIC_API_URL
ARG EXPO_PUBLIC_KEYCLOAK_URL=
ENV EXPO_PUBLIC_KEYCLOAK_URL=$EXPO_PUBLIC_KEYCLOAK_URL
RUN npm run build:web

# 2. Build Caddy itself, with patched Go libraries.
# Caddy 2.11.9 ships Go libraries with known HIGH issues (checked 2026-12-17):
#   golang.org/x/net < 0.64.0 (CVE-2026-97044, CVE-2026-97047),
#   github.com/klauspost/compress < 1.20.2 (CVE-2026-116591).
# Remove the --replace lines once a Caddy release includes these versions.
FROM caddy:2.11.9-builder-alpine AS caddy
RUN xcaddy build v2.11.9 \
      --replace golang.org/x/net=golang.org/x/net@v0.64.0 \
      --replace github.com/klauspost/compress=github.com/klauspost/compress@v1.20.2 \
      --output /usr/bin/caddy

# 3. Serve them. Only Caddy and the built files end up in the final image.
FROM caddy:2.11.9-alpine AS serve
COPY --from=caddy /usr/bin/caddy /usr/bin/caddy
# Take the Alpine security fixes released since the base image was built (busybox, openssl...).
# GitHub Actions never takes this stage from its cache (no-cache-filters: serve), or the fixes would be old.
RUN apk upgrade --no-cache \
 && addgroup -S agridirect && adduser -S -G agridirect agridirect \
 && mkdir -p /data /config && chown -R agridirect:agridirect /data /config
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
USER agridirect
EXPOSE 8080
