# scripts/

| Script | What it does |
|---|---|
| `stack.sh` | Start, stop, restart, rebuild or reset the containers. Run it with no arguments for a numbered menu; option `d` (or `dev`) starts the frontend with hot reload on port 8081; or give a command (`up`, `down`, `logs`...) for scripts and CI. `./scripts/stack.sh --help` lists every command and option. |
| `test-backup.sh` | Makes a backup, restores it into a separate empty PostgreSQL and MinIO, compares every table and file, cleans up. Run it with `./scripts/stack.sh backup-test`; CI does too. |
| `check-repo.sh` | Safety checks run in CI (and locally): no Office/PDF files, no `.env` or key files, no file over 1 MB, Conventional Commit titles, no AI attribution lines. `./scripts/check-repo.sh origin/develop` also checks your commits. |
