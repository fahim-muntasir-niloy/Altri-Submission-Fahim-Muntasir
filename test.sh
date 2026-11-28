#!/usr/bin/env bash
# Runs every test, unattended: backend rules + API + rules report (pytest), then the
# two-browser meeting test (Playwright). Needs Docker and Node.
#
# Builds and starts the Compose stack and waits until it's healthy, so it works from a
# fresh clone. pytest uses its own altri_test database; the e2e test uses the running
# app and ends any meeting it (or a crashed earlier run) left open.
set -uo pipefail
cd "$(dirname "$0")"

docker compose up --build --detach --wait || exit 1

failed=()

echo "== Backend: rules, API, rules report (pytest) =="
docker compose exec -T backend pytest || failed+=("backend")

echo "== End-to-end: two-browser meeting (Playwright) =="
(
  cd frontend || exit 1
  [ -d node_modules ] || npm ci --no-audit --no-fund || exit 1
  npx playwright install chromium || exit 1
  npm run test:e2e
) || failed+=("e2e")

if [ ${#failed[@]} -gt 0 ]; then
  echo "FAILED: ${failed[*]}"
  exit 1
fi
echo "All tests passed."
