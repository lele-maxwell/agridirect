# scripts/

| Script | What it does |
|---|---|
| `check-repo.sh` | Safety checks run in CI (and locally): no Office/PDF files, no `.env` or key files, no file over 1 MB, Conventional Commit titles, no AI attribution lines. `./scripts/check-repo.sh origin/develop` also checks your commits. |
