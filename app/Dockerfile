# agridirect-app: the PWA, built with Node, served by Caddy.
# Base images are pinned to exact versions; Dependabot proposes updates.

# 1. Build the web files.
FROM node:22.23.5-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG VERSION=dev
ENV EXPO_PUBLIC_VERSION=$VERSION
RUN npm run build:web

# 2. Build Caddy itself, with patched Go libraries.
# Caddy 2.11.9 ships golang.org/x/net v0.60.0, which has CVE-2026-78661 (HIGH).
# Remove the --replace line once a Caddy release includes x/net 0.62.0 or later.
FROM caddy:2.11.9-builder-alpine AS caddy
RUN xcaddy build v2.11.9 \
      --replace golang.org/x/net=golang.org/x/net@v0.62.0 \
      --output /usr/bin/caddy

# 3. Serve them. Only Caddy and the built files end up in the final image.
FROM caddy:2.11.9-alpine
COPY --from=caddy /usr/bin/caddy /usr/bin/caddy
RUN addgroup -S agridirect && adduser -S -G agridirect agridirect \
 && mkdir -p /data /config && chown -R agridirect:agridirect /data /config
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
USER agridirect
EXPOSE 8080
