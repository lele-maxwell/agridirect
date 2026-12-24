# Backup and restore

What is copied, how often and why: [backups.md](../features/backups.md). Tool: [decision 0006](decisions/0006-backups-with-restic.md).

## Set up (once, on the server)

1. Open S3 storage at **another company** than the server's. Make one private bucket and a key that can only use
   that bucket. Switch on versioning or object lock with about 30 days, so that somebody who takes over the server
   cannot wipe the copies for good.
2. Open an account at a "dead man's switch" service (it emails you when an expected call does not come). Set it to
   one call a day with 2 hours of grace.
3. In `/opt/agridirect/.env` fill in `BACKUP_REPOSITORY`, `BACKUP_S3_ACCESS_KEY`, `BACKUP_S3_SECRET_KEY`,
   `BACKUP_PASSWORD` (`openssl rand -hex 32`) and `BACKUP_PING_URL`.
4. **Put the whole `.env` in a password manager.** Without `BACKUP_PASSWORD` nobody can open the copies.
5. `docker compose up -d backup`, then make the first copy: `docker compose exec backup backup`.

## Look at the copies

```sh
docker compose logs --tail 30 backup
docker compose exec backup restic snapshots
```

## The server is lost: start again from a copy

1. Prepare a new server ([deployment.md](deployment.md), steps 1 to 4). Put `.env` back from the password manager.
   Copy the files from `deploy/` as the deploy workflow does (`compose.prod.yml` becomes `compose.yml`).
2. Start **only** the storage. The API and Keycloak would create their own tables first:

   ```sh
   docker compose up -d postgres minio
   ```

3. Put the newest copy back, or an older one with its ID from `restic snapshots`:

   ```sh
   docker compose run --rm backup restore
   docker compose run --rm backup restore 1a2b3c4d
   ```

4. Start everything: `docker compose up -d`. Point the domain to the new server.
5. Check: the site opens, a listing shows its photo, a seller and an admin can sign in.

## The server is fine, but the data is damaged

`restore` refuses to write over data. Keep the damaged data until you are sure:

1. `docker compose down`
2. Copy the volumes `agridirect_pgdata` and `agridirect_miniodata` to other volumes, then remove those two.
3. Go on from step 2 above.

Everything after the copy was made is lost, for all users. For one lost listing, restore on another computer instead
and take only that listing.

## Every three months

Restore the newest real copy on a separate empty server or computer, do the check in step 5, delete it again, and
write the date here.

| Date | Copy | Result |
|---|---|---|
| | | |
