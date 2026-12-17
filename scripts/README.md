# scripts/

| Script | What it does |
|---|---|
| `stack.sh` | Start, stop, restart, rebuild or reset the containers, with or without deleting the data volumes. `./scripts/stack.sh --help` for every command and option. |
| `check-repo.sh` | Safety checks run in CI (and locally): no Office/PDF files, no `.env` or key files, no file over 1 MB, Conventional Commit titles, no AI attribution lines. `./scripts/check-repo.sh origin/develop` also checks your commits. |
