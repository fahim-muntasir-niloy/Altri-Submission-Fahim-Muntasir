# Altri take-home: team meetings tracker

## Setup

Needs Docker only.

```bash
docker compose up --build
```

- App: http://localhost:3000 · API: http://localhost:8000 · API docs: http://localhost:8000/docs
- Postgres runs inside Compose (not published on the host). Migrations and seed data load on start; restarts keep data. `SEED_RESET=1 docker compose up` starts from fresh seed data.
- "Now" is `APP_NOW` (default `2026-11-11T15:00:00Z`): `APP_NOW=2026-11-18T15:00:00Z docker compose up`.

### Rules report

```bash
docker compose exec backend python -m app.cli.rules_report > rules_report.json
docker compose exec -e APP_NOW=2026-11-18T15:00:00Z backend python -m app.cli.rules_report
```

It always reports on a freshly seeded database: it reseeds inside a transaction and rolls back, so app data is untouched. `--current-data` reports on the data as it is.

### Tests

All tests, unattended, from the repo root (needs Docker and Node; on Windows run it from Git Bash):

```bash
./test.sh
```

It builds and starts the stack, waits until it's healthy, runs the backend tests and then the end-to-end test, and exits non-zero if either fails. To run one part:

```bash
docker compose exec backend pytest
```

Tests use their own database (`altri_test`), created and migrated automatically, with the fixed `APP_NOW`.

End-to-end (Playwright, needs Node and the stack running from `docker compose up`):

```bash
cd frontend && npm ci && npx playwright install chromium   # once; ./test.sh does this itself
npm run test:e2e
```

One test, two browser contexts: the facilitator (Avery, Admin) and a Team Member (Blake) each sign in through the picker. The facilitator starts the meeting and moves to IDS and then Conclude, and the member's page follows within 2 s each time. End asks both for stars, and both browsers show the summary.

- **Fixtures and clock:** the test uses the seeded users and team, and the stack's default `APP_NOW`. It checks section names, ratings and the summary, never timer values, so wall-clock time doesn't matter. It ends its own meeting, and first ends any meeting a crashed run left open, so it reruns without a reseed. Backend tests freeze the real clock that meeting timers run on and move it forward on purpose.
- **Failure artifact:** `frontend/e2e/artifacts/failed-follow-trace.zip` is the trace from a run where the member's page was deliberately expected to show "Conclude" while the facilitator had moved to IDS. Open it with `npx playwright show-trace e2e/artifacts/failed-follow-trace.zip`. Traces are kept only on failure (`playwright.config.ts`).

## Assumptions

- **Seed is "safe to rerun"** means a rerun never fails or duplicates rows and keeps data users changed. `python -m app.cli.seed --reset` wipes and reloads. The rules report doesn't need it: it always computes on a fresh seed.
- **Seeded meetings' links:** the seed doesn't say which meeting solved an Issue or created a To-Do, so the seed script infers it from the team's meeting running at that time (`i6`, `t30` → `mt2`; `i7`, `t20` → `mt1`).
- **Rules report Rocks** are the current quarter's (quarter of today in company time), matching the Team page.
- **Timestamps after `APP_NOW`** are used as recorded: running the report at a date earlier than the seed's now still counts later `done_at` / `solved_at` values. Other dates are assumed to be later than the seed's now.
- **A score in the current week** gets a real on/off-track status; `pending` is only for a missing score in the current week.
- **Issue order tiebreak:** equal priority and equal `created_at` fall back to id order, so the list is always deterministic.
- **Sign-in** is a seeded user switcher (allowed by the brief): pick a user, get a signed bearer token. No passwords. The frontend keeps the token in `localStorage`, which is fine for a demo sign-in with nothing secret to steal; a real app would use an httpOnly cookie.
- **Make it an Issue** only creates an Issue for an off-track cell; on any cell it returns the existing unsolved Issue if there is one (200), and refuses otherwise (409).
- **Solved Issues can still get To-Dos**, since a team may solve first and add the follow-up after.
- **Score edits** are limited to the 13 weeks shown on the Scorecard, up to the current week.
- **Meetings:** the facilitator can move to any section, forwards or back, and end from any section. Choosing the current section again doesn't reset its timer.
- **Joining** a meeting is explicit (the meeting page joins on load); attendance isn't removed when someone closes the tab.
- **Ratings** open in Conclude and can be changed until the meeting ends; only attendees who are Admins or Team Members can rate.
- **Ending asks for stars first:** End meeting moves to Conclude and pops up a 10-star rating for every attending Admin and Team Member. The facilitator sees who has rated, then ends it or keeps going. Nothing ends on a timer; `POST …/end` still ends the meeting directly.
- **Meeting clock:** `APP_NOW` is fixed, so meeting times (section start, end, the timer) run on a per-meeting clock that starts at `APP_NOW` and moves at real speed. Rules always use `APP_NOW`.
- **Summary Measurable statuses** are for the last closed week at the meeting's start, recorded when the meeting ends.
