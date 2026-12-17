# 0002 – MinIO image: community fork, pinned

**Status:** accepted
**Date:** 2026-12-17

## Context

MinIO's free edition went into maintenance mode in late 2025, and in September 2026 MinIO removed its images from Docker Hub and stopped anonymous pulls from Quay. `minio/minio` can no longer be pulled.

## Decision

Keep MinIO (decided 2026-12-17) and use the community-maintained fork image `pgsty/minio`, pinned to an exact release (`RELEASE.2026-08-04T00-00-00Z`), with `pgsty/mc` for creating buckets.

## Why

Same MinIO server and S3 API as chosen, still pullable and still receiving releases. The app only talks S3, so moving to Garage, SeaweedFS or a hosted S3 service later is a configuration change.

## Consequences

- Update the pinned tag deliberately; the nightly Trivy scan and Dependabot help spot new issues.
- MinIO is never exposed directly: Caddy serves only the public photo buckets under `/media`, and the console is off in production.
- Review this before launch (architecture.md, "File storage after MinIO").
