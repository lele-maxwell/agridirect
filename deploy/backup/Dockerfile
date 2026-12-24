# agridirect-backup: nightly encrypted copies (docs/features/backups.md).
# From the PostgreSQL image, so pg_dump is always the same version as the server.
FROM pgsty/mc:RELEASE.2026-12-16T00-00-00Z AS mc

FROM postgres:17.12-alpine AS serve
# restic encrypts and stores the copies; mc reads the files from MinIO.
# This stage is never taken from the cache in GitHub Actions, so the Alpine security fixes are new.
RUN apk upgrade --no-cache && apk add --no-cache restic tzdata ca-certificates \
 && rm /usr/local/bin/gosu   # of the PostgreSQL image, not used here, with known security problems
COPY --from=mc /usr/bin/mc /usr/local/bin/mc
COPY lib.sh /usr/local/lib/backup-lib.sh
COPY backup.sh /usr/local/bin/backup
COPY restore.sh /usr/local/bin/restore
COPY schedule.sh /usr/local/bin/schedule
RUN chmod 755 /usr/local/bin/backup /usr/local/bin/restore /usr/local/bin/schedule \
 && mkdir -p /work && chown postgres:postgres /work && chmod 1777 /work
ENV TZ=Africa/Douala HOME=/tmp MC_CONFIG_DIR=/tmp/mc RESTIC_CACHE_DIR=/work/cache
USER postgres
ENTRYPOINT []
CMD ["schedule"]
