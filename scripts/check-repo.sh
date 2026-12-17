#!/usr/bin/env bash
# Repository safety checks. Runs in CI on every pull request, and you can run it locally:
#   ./scripts/check-repo.sh            # check tracked files
#   ./scripts/check-repo.sh origin/develop  # also check the commits since origin/develop
# It fails when the public repository would receive something it must never hold.
set -euo pipefail

fail=0
say() { printf '%s\n' "$*"; }
bad() { printf '::error::%s\n' "$*"; fail=1; }

files=$(git ls-files)

# 1. Office documents and PDFs: they may hold names or phone numbers. Convert to Markdown in docs/.
while IFS= read -r f; do
  case "${f,,}" in
    *.pdf|*.doc|*.docx|*.xls|*.xlsx|*.ppt|*.pptx|*.odt|*.ods)
      bad "$f: documents (PDF, Word, Excel...) are not allowed in the repository." ;;
  esac
done <<< "$files"

# 2. Secrets files: only .env.example may be committed.
while IFS= read -r f; do
  base=$(basename "$f")
  case "$base" in
    .env.example) ;;
    .env|.env.*|*.pem|*.key|*.p12|*.jks|*.p8) bad "$f: secret files must never be committed. Use .env (ignored by git)." ;;
  esac
done <<< "$files"

# 3. Large files (over 1 MB) usually mean a document or a build output slipped in.
while IFS= read -r f; do
  [ -f "$f" ] || continue
  size=$(wc -c < "$f")
  if [ "$size" -gt 1048576 ]; then bad "$f: file is $((size / 1024)) KB. Files over 1 MB are not allowed."; fi
done <<< "$files"

# 4. Commits: author is the project owner's identity, no AI attribution lines, Conventional Commits subject.
if [ $# -ge 1 ]; then
  base="$1"
  commits=$(git rev-list --no-merges "$base"..HEAD) || { bad "cannot read commits since $base."; commits=""; }
  for c in $commits; do
    short=$(git rev-parse --short "$c")
    who=$(git show -s --format='%an <%ae> / %cn <%ce>' "$c")
    msg=$(git show -s --format='%B' "$c")
    subject=$(git show -s --format='%s' "$c")
    if grep -qiE 'claude|anthropic' <<< "$who"; then bad "commit $short: author or committer is $who."; fi
    if grep -qiE '^(co-authored-by:.*(claude|anthropic)|claude-session:)|generated with \[?claude' <<< "$msg"; then
      bad "commit $short: remove the AI attribution line from the commit message."
    fi
    if ! grep -qE '^(feat|fix|docs|refactor|test|chore|ci|build|perf|style|revert)(\([a-z0-9-]+\))?!?: .+' <<< "$subject"; then
      bad "commit $short: subject '$subject' must look like 'type(scope): what changed' (see AGENTS.md, section Git)."
    fi
  done
fi

if [ "$fail" -ne 0 ]; then say "Safety checks failed. See the errors above."; exit 1; fi
say "Safety checks passed."
