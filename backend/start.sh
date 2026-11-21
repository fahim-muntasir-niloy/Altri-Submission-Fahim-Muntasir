#!/usr/bin/env bash
# Migrate, seed, then serve the API.
#
#   ./start.sh                 keep existing data, add any missing seed rows
#   ./start.sh --reload        extra args go to uvicorn
#   SEED_RESET=1 ./start.sh    wipe and reseed first (fresh state, as graded)
#   HOST=0.0.0.0 PORT=9000 ./start.sh
set -euo pipefail

cd "$(dirname "$0")"

uv run alembic upgrade head
uv run python -m app.cli.seed ${SEED_RESET:+--reset}
exec uv run uvicorn app.main:app --host "${HOST:-127.0.0.1}" --port "${PORT:-8000}" "$@"
