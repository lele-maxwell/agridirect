# 0006 – Backups with restic

**Status:** accepted
**Date:** 2026-12-24

## Context

All data is in Docker volumes on one server. If the server is lost, so is the data. Copies must leave the server,
be unreadable to the storage company (they hold phone numbers and certificates) and not cost much.

## Decision

One small container, `backup`. Every night at 02:00 it dumps both databases (`pg_dump`), copies the photo buckets
(`mc mirror`), and gives both to [restic](https://restic.net), which encrypts them and sends them to S3 storage at
another provider. Copies of the last 30 days are kept.

## Why

- restic encrypts before sending and stores a file that did not change only once, so photos are sent once and still
  belong to every night's copy.
- One command deletes what is older than 30 days, and a deleted photo goes when the last copy that has it goes.
- Any S3 storage works, and so does a plain folder. Development and production run the same program.
- Copying the volumes instead would mean stopping the database, or risking a broken copy.

## Consequences

- **Without `BACKUP_PASSWORD` the copies cannot be opened by anyone.** It is kept outside the server too.
- `.env` is not in the backup. Keep a copy of it in a password manager.
- Photos are on the server's disk twice (restic reads files, not MinIO).
- The server can also delete its backups, so somebody who takes over the server could. Choose storage that keeps
  deleted files for some time (versioning or object lock) and switch that on.
- Up to one day of changes can be lost. `pg_dump` more often, or WAL archiving, can come later.
