# Docker Compose

## Goal

`docker compose up` starts Postgres, the backend (migrated and seeded) and the frontend, with nothing else installed or configured (brief 2.7). The documented commands (`seed`, `rules_report`, `pytest`) work through `docker compose exec backend …`. The rules report gives fresh-seed values in one command.

Out of scope: production hardening (TLS, secrets management, image size tuning), CI.

## Approach and decisions

- **Services:** `db` (`postgres:17`, named volume, health check, port not published so it can't clash with a local Postgres), `backend` (port 8000), `frontend` (port 3000). Start order follows health checks: db → backend → frontend.
- **Backend image:** `python:3.15-slim` + the pinned `uv` binary. Dependencies installed from `uv.lock` (`--frozen`) in a cached layer before the source is copied. Dev dependencies are included so `docker compose exec backend pytest` works. The venv is on `PATH`. Build context is the repo root, because the backend also needs `seed/seed.json` and `rules_report.json` (snapshot test).
- **Backend start:** the same `start.sh` as local runs (migrate → seed → serve), with `HOST=0.0.0.0`. Seeding on every start only inserts missing seed rows, so restarts keep data (`SEED_RESET=1` wipes it).
- **Config:** compose sets `DATABASE_URL`, `SECRET_KEY`, `APP_NOW`, `CORS_ORIGINS`. `SECRET_KEY` and `APP_NOW` can be overridden from the shell or a root `.env`; the compose default for `SECRET_KEY` is a clearly named demo value so `docker compose up` works with zero setup.
- **Frontend image:** multi-stage Node build with Next.js `output: "standalone"`, run as a non-root user. `NEXT_PUBLIC_API_URL` is a build arg (default `http://localhost:8000`), because the browser calls the API directly.
- **Rules report on a fresh seed, always:** the report now resets and reseeds inside a transaction, builds the report, and rolls back. So `docker compose exec backend python -m app.cli.rules_report` prints the graded fresh-seed values even after people have used the app, and leaves their data untouched. `--current-data` reports on the data as it is.

## Todos

- [x] Rules report runs on a fresh seed in a rolled-back transaction (+ test)
- [x] `backend/Dockerfile`, root `.dockerignore`
- [x] `frontend/Dockerfile`, `frontend/.dockerignore`, `output: "standalone"`
- [x] `docker-compose.yml`
- [x] Verify: `docker compose up --build` from scratch, health, login + team API, frontend serves, `exec` commands (seed, rules report diff, pytest)
- [x] README setup + CLAUDE.md commands

## Notes from verification

- Verified from an empty volume: migrations + seed on start, all three services healthy, `/docs` 200, login + team API, CORS preflight from :3000, frontend 200, reseed is a no-op, rules report identical to the committed file, report at another `APP_NOW`, 153 tests pass inside the container, two WebSocket clients sync in ~14 ms.
- Ports 8000/3000 must be free on the host (a local `uvicorn` on 8000 blocks the backend from starting).

## Open questions and assumptions

- **Demo secret in compose:** acceptable for a local take-home stack; documented, overridable.
- **Tests inside the container** create `altri_test` next to the app database (the compose Postgres user can create databases).
