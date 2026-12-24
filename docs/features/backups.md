# Feature: nightly backups

**Status:** approved
**Date:** 2026-12-24

## Who needs it and why

Everybody: without a copy somewhere else, a broken server means that all farmers, listings, photos and payments are gone.

## What it does

| | |
|---|---|
| **When** | Every night at 02:00 (Cameroon), and before each new release |
| **What** | The app's database, the sign-in database, and the three file buckets (photos, shop photos, certificates) |
| **Where** | S3 storage at another provider, encrypted. In development: the folder `backups/` (not in git) |
| **Kept** | 30 days. A photo still in use is always in the newest copy, however old it is |
| **If it fails** | Two more tries, 10 minutes apart, then a message to `BACKUP_PING_URL` |

- The database is dumped before the files are copied, so every photo it names is in the same copy.
- `BACKUP_PING_URL` is the address of a "dead man's switch" service: it is called after each good backup and sends
  an email when the call does not come, or when the backup says it failed.
- **Restoring only works into empty databases and buckets.** It refuses to write over data.
- Not in the backup: the code (GitHub), and `.env` (keep it in a password manager).

## How to use it

In development:

```sh
./scripts/stack.sh backup        # make a copy now
./scripts/stack.sh backup-test   # make a copy, restore it into a separate empty set, compare, clean up
```

`backup-test` also runs in GitHub Actions for each change to the containers.
In production: [backup-and-restore.md](../architecture/backup-and-restore.md).

## Out of scope

Copies more often than each night, a page in the admin screens, choosing the storage and the email service (when
the server is rented).

## Tried for real (2026-12-24, development data)

- A copy was restored into a separate empty set: every row of all 119 tables compared and all 11 files were the same.
- The API and Keycloak started on the restored data: same listings, same accounts, same sign-in keys.
- Sent to and restored from S3 storage (a second MinIO), not only a folder.
- Wrong key, wrong database password and restoring over data all stop with a message and change nothing.
- The schedule ran at its set time and called the ping address; three failures in a row called `/fail`.
- Copies of 31 and 45 days old were deleted, one of 29 days stayed. No names or phone numbers readable in the store.
- **Not tried:** a real storage company, the real warning email, and the backup before a release (no server yet).
