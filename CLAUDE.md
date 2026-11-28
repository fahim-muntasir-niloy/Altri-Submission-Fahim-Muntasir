# CLAUDE.md

Context and rules for working in this repo. Read this before any change.

## Project

Fahim Muntasir's take-home assessment for Altri. Leadership teams track weekly Measurables (Scorecard), quarterly Rocks, To-Dos and Issues, and run a real-time Level 10 Meeting (Scorecard → IDS → Conclude).

- The brief is the source of truth for scope: `docs/assessment-brief.docx`. Its domain and terms are modelled on Ninety (EOS edition); where Ninety differs, the brief wins. Don't use the Ninety or EOS name in the product, UI or docs.
- Seed data: `seed/seed.json`. Rules report format: `docs/project_rules.md`.
- A solid core beats a wide, shaky one. Don't build anything the brief lists as out of scope. Bonus items come only after the core is done and tested.

## Stack

- **Frontend:** Next.js (App Router) + TypeScript (strict) + shadcn/ui + Tailwind
- **Backend:** Python (UV) + FastAPI + Pydantic v2
- **DB:** Postgres, schema changes only through migrations (Alembic)
- **Infra:** Docker Compose. `docker compose up` starts the whole stack with seed data loaded.
- **Tests:** pytest (rules + API), Playwright (end-to-end, two browsers)

## Repo layout

```
frontend/          Next.js app (structure below)
backend/           FastAPI app (structure below), migrations, tests, start.sh
docs/
  assessment-brief.docx
  project_rules.md     Starter notes: seed conventions + rules report format (given, don't edit)
  decisions.md         One-page decision record (brief 2.8)
  scaling.md           Note on supporting 1,000 companies (brief bonus)
  features/<name>/     One folder per feature (see Workflow)
DESIGN.md          Frontend design system
seed/seed.json
rules_report.json  Committed output of the rules report command
```

## Code organization

Split code by layer, then by domain inside each layer: one file per domain (`issues.py`, `todos.py`, …), never one file holding everything. When a file grows past one clear job, split it. New code goes in the folder for its layer; if no folder fits, add one and list it here.

### Backend (`backend/`)

```
app/
  main.py            App assembly only: lifespan, middleware, error handlers, include routers
  core/              App-wide plumbing: config.py, db.py (engine/session), clock.py, security.py (tokens)
  models/            SQLAlchemy tables, one file per domain; base.py holds Base + constraint helpers
  schemas/           Pydantic request/response models, one file per domain; common.py for shared types
  routers/           HTTP routes, one file per domain. Thin: parse input, call a service, return a schema
  dependencies/      FastAPI dependencies: db.py (Session), auth.py (CurrentUser), access.py (TeamRead/TeamWrite)
  services/          Data access + use cases, one file per domain. Every function takes a TeamAccess
  rules/             Pure business rules (brief 2.6): no DB, no I/O, no clock
  realtime/          Meeting sync: events.py (pg_notify publish), hub.py (sockets per meeting), listener.py (LISTEN loop)
  utils/             Small shared helpers: errors.py (ApiError, handlers), params.py, formatting.py
  cli/               Commands run with `python -m app.cli.<name>`: seed.py, rules_report.py
migrations/          Alembic (versions/ = one file per migration)
tests/               Mirrors app/: rules/, api/, db/, cli/, core/; conftest.py sets up the test DB
```

- Dependency direction: `routers → dependencies/services → rules/models/schemas → core/utils`. Rules import nothing from the app except other rules. Routers never query the DB directly.
- Business logic goes in `rules/` (pure) or `services/`, never in routers or schemas.

### Frontend (`frontend/`)

```
app/                 Routes only (App Router): page.tsx, layout.tsx, loading/error. Thin, compose components
components/
  ui/                shadcn/ui primitives (generated; don't hand-edit beyond theming)
  <domain>/          Feature components, one folder per domain: auth/, users/, team/, insights/, scorecard/, issues/, todos/, rocks/, meeting/, layout/ (shell, sidebar, providers)
  shared/            Small pieces used by several domains (section card, status badge)
hooks/               TanStack Query hooks, one file per domain (use-issues.ts, use-scorecard.ts, …), plus small UI hooks (use-mobile.ts)
lib/
  api/               Typed API client: client.ts (fetch wrapper, error shape), session.ts (stored token), one file per domain
  schemas/           zod schemas for forms, one file per domain, mirroring backend validation
  utils/             Small shared helpers: index.ts (cn, the shadcn `@/lib/utils` alias), format.ts
types/               Shared TS types not generated from the API
e2e/                 Playwright tests
```

- Components never call `fetch`: component → hook (`hooks/`) → API client (`lib/api/`).
- Pages in `app/` hold no business logic and no data fetching beyond calling hooks.

## Commands

Keep this section current when commands change.

```bash
docker compose up --build                     # db + backend (:8000, /docs) + frontend (:3000), seeded
SEED_RESET=1 docker compose up                # same, wiping data back to the seed
docker compose exec backend python -m app.cli.seed  # add missing seed rows (safe to rerun)
docker compose exec backend python -m app.cli.rules_report > rules_report.json  # always on a fresh seed
docker compose exec -e APP_NOW=2026-11-18T15:00:00Z backend python -m app.cli.rules_report
./test.sh                                     # ALL tests: starts the stack, pytest, then Playwright
docker compose exec backend pytest            # rule + API tests (own altri_test DB)
cd frontend && npx playwright install chromium  # once, for e2e
cd frontend && npm run test:e2e              # e2e against the running stack (keeps traces on failure)
```

Local backend (no Docker; reads repo-root `.env.dev`, see `.env.example`):

```bash
./backend/start.sh --reload                   # migrate + seed + serve on :8000 (docs at /docs)
SEED_RESET=1 ./backend/start.sh               # same, but wipe and reseed first

cd backend
uv sync                                       # install deps into backend/.venv
uv run alembic upgrade head                   # apply migrations
uv run python -m app.cli.seed                 # add missing seed rows (safe to rerun)
uv run python -m app.cli.seed --reset         # wipe our tables and reseed (graded state)
uv run python -m app.cli.rules_report > ../rules_report.json  # fresh seed in a rolled-back tx
uv run uvicorn app.main:app --reload          # serve only
uv run pytest                                 # tests; creates + migrates <db>_test, never touches dev data
uv run ruff format . && uv run ruff check .   # format + lint
uv run alembic revision --autogenerate -m "…" # new migration; review it before applying
```

## Workflow

1. **Plan before code.** For every feature, create `docs/features/<feature-name>/plan.md` first, with:
   - Goal and what is out of scope
   - Approach, and the API/data/design decisions with their tradeoffs
   - Todos as a checklist
   - Open questions, and the assumptions I made to answer them
2. The plan is the ground truth. Update it whenever the approach changes, and tick todos off as they're done, so work can be paused and resumed from the doc alone.
3. Decisions that touch brief 2.8 (data model, API, real-time, duplicate Issues, summary immutability) also go into `docs/decisions.md`.
4. Assumptions about ambiguous spec points go into the README's Assumptions section.
5. Don't mark a feature done until its tests pass.

## Domain rules (must be exact)

These are checked against an answer key. Get them right before anything else.

- **Time:**
  - Company time zone is `America/Chicago`.
  - A week runs Monday 00:00:00 to Sunday 23:59:59 local time. A quarter is a calendar quarter.
  - Always compute boundaries with `zoneinfo`, never a fixed offset. The 13-week window crosses the Nov 1 DST change.
- **Now:**
  - Read "now" only from `APP_NOW` (default `2026-11-11T15:00:00Z`), through one `clock.now()` helper.
  - Never call `datetime.now()`, `Date.now()` or `new Date()` for business logic.
  - The one exception is the meeting clock: `clock.real_now()` measures elapsed time, and a meeting's times are `started_at + (real now − real_started_at)` (`rules.meetings.meeting_now`). Never use it for rules.
- **Storage:** timestamps are UTC `timestamptz`. Due dates are a plain `date` in company time.
- **Rounding:** round half up. In Python use `Decimal` + `ROUND_HALF_UP`, never `round()`. Don't round in JS; display what the API returns.
- **Rules:** all rules in brief 2.6 live as pure functions in `backend/app/rules/`. The rules report and the API use the same functions, with no duplicate logic in the frontend.
- **Week labels:** "last closed week" means the full week before the current one. Weeks are named by their Monday in company time (`week_start`, e.g. `2026-11-02`).
- **Today:** the date of `APP_NOW` in company time. Used for overdue To-Dos and past-due Milestones.
- **Status values:** Measurables are `on_track`, `off_track` or `pending`. Rocks are `on_track`, `off_track` or `complete`.
- **Percentages and ratings:** percentages are whole numbers, ratings have one decimal, both rounded half up.
- **To-Do completion target:** `meets_target` compares the exact ratio (`done / due`) with 90%, never the rounded percent.

## Seed data

- Default `APP_NOW` is `2026-11-11T15:00:00Z` (Wed Nov 11, 2026, 9:00 AM Chicago). All seed timestamps are UTC.
- `due_date` values are calendar dates in company time.
- `source` on an Issue links it to a Measurable and a week. `source_issue_id` on a To-Do links it to an Issue.
- The two seed meetings (`mt1`, ...) have already ended; their summaries are part of the rules report.
- Keep the seed ids (`u1`, `m1`, `t12`, `team_lead`, ...) as primary keys. The rules report is keyed by them. Don't replace them with generated UUIDs.

## Rules report

`python -m app.cli.rules_report` prints JSON for the current `APP_NOW`, in the exact shape given in `docs/project_rules.md`. It is graded against an answer key on a freshly seeded DB, and also at other `APP_NOW` values, so compute every value from data. Never hardcode dates, weeks or ids.

- Built only from the pure functions in `app/rules/`. No logic of its own beyond shaping output.
- Include every team, and every Measurable with all 13 weeks ending with the current week (Aug 17 to Nov 9 at the default `APP_NOW`).
- `todo_completion` includes every one of those 13 weeks. A week with nothing due is `null`, otherwise `{due, done, rate_percent, meets_target}`.
- Sort id lists as plain strings (`t12` before `t30`), except `issue_order`, which lists unsolved Issues in Issue order.
- `meetings` covers ended meetings only, keyed by meeting id. `scorecard_week` is the week the meeting reviewed. `rating` is `null` if no one rated.
- `now` is `APP_NOW` as ISO 8601 UTC.

## Backend conventions

- **Authorization:**
  - Every endpoint enforces roles and team membership on the server, through a shared dependency, never ad hoc per route.
  - That dependency (`dependencies/access.py`) returns a `TeamAccess` (user, team); `TeamWrite` also refuses Observers. Every service function takes a `TeamAccess` and filters by its `team_id`. Never query team data without one.
  - No Postgres RLS for now (reason in `docs/decisions.md` §2).
  - Team access is checked on every request, including by guessed ID.
  - Observers can never write.
- **Validation:** Pydantic models for every request and response. Reject unknown or invalid input at the API.
- **Integrity in the DB:** use constraints (FKs, CHECKs, NOT NULL, unique/partial-unique indexes), not just app checks. Examples:
  - One unsolved Issue per (measurable, week): partial unique index + `INSERT … ON CONFLICT DO NOTHING`, then return the existing row.
  - One active meeting per team: partial unique index.
  - Ratings are 1–10 (CHECK).
- **Concurrency:** assume two users click at the same moment. Use the DB, not in-process locks.
- **API:** REST, resource-oriented, consistent error shape `{ "error": { "code", "message" } }`. OpenAPI docs must stay accurate. Add a summary and the response models to each route.
- **Meeting real-time:**
  - The server owns meeting state and the timer: persist `section` + `section_started_at`, and clients compute elapsed time.
  - Late joins and reconnects get the full current state on connect.
  - Sections never auto-advance.
  - Every write that changes team or meeting data calls `realtime.events.publish(...)` before commit, so open meeting pages update.

## Frontend conventions

- Always follow `DESIGN.md` for any UI change. Don't break existing UI; check affected pages after a change.
- Use shadcn/ui components before writing custom ones, and libraries before hand-rolled code (`next-themes`, `sonner`, react-hook-form + zod).
- Icons: `lucide-react` only (shadcn `iconLibrary` is lucide). Give actions, section titles and metadata an icon.
- **State:** server state goes through one data layer (TanStack Query) with typed API clients. No ad hoc `fetch` in components.
- **Forms:** react-hook-form + zod, mirroring backend validation.
- Hiding a button is UX only, never authorization.
- The meeting page must be readable under time pressure: large timer, clear current section, minimal clutter.

## Testing

- **Rules:** at least one boundary case per rule (week edges, DST, exactly-90%, Milestone due today, half-up rounding, no priority last).
- **Rules report:** snapshot test against committed `rules_report.json` at the default `APP_NOW`, plus at least one run at a different `APP_NOW` checking the 13-week window shifts and `null` weeks appear.
- **API:**
  - A Team Member reading another team's data is refused.
  - An Observer write is refused.
  - Concurrent Make it an Issue requests return one Issue.
- **E2E:** one Playwright test with two browser contexts. The facilitator advances the agenda and the second browser follows. Keep the trace on failure.
- Tests run unattended against fresh seed data and a fixed `APP_NOW`. No reliance on wall-clock time or test order.

## Code style

- Comment the why, not the what. No comments that restate the code.
- **Python:** type hints everywhere, ruff for lint and format. Follow the folder structure in Code organization.
- **TS:** strict mode, no `any`, ESLint + Prettier. Follow the folder structure in Code organization.
- Small, focused modules. No dead code or commented-out blocks.
- Don't add dependencies without a reason noted in the feature plan.

## Commits

- Commit per feature or logical group of files. Don't split hunk by hunk.
- Short, imperative messages, e.g. `Add Make it an Issue with duplicate guard`.
- No AI attribution: no `Co-Authored-By`, no "Generated with" lines, no signatures.
- Never commit secrets or `.env` files. Commit `.env.example` instead.
- Keep `rules_report.json` in sync with the rules: regenerate and commit it whenever a rule changes.