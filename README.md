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

```bash
./test.sh        # everything, unattended (needs Docker and Node; on Windows use Git Bash)
```

It starts the stack, waits until it's healthy, then runs pytest (rules, API, rules report snapshot) and the Playwright test, and fails if either fails. Separately: `docker compose exec backend pytest`, or `cd frontend && npm run test:e2e` against the running stack.

- **Backend tests** use their own `altri_test` database, reseeded for each test, with the fixed `APP_NOW`. The real clock that meeting timers use is frozen and moved forward on purpose.
- **End-to-end:** one test with two browser contexts. Avery (Admin) starts the meeting and moves to IDS and then Conclude, and Blake's page follows within 2 s each time. End asks both for stars, and both see the summary. It uses the seeded users and checks sections and the summary, never timer values. It first ends any meeting a crashed run left open, so it reruns without a reseed.
- **Failure artifact:** `frontend/e2e/artifacts/failed-follow-trace.zip`, from a run that deliberately expected "Conclude" while the facilitator had moved to IDS (`npx playwright show-trace <file>`). Traces are kept only on failure.

## Assumptions

- **Seed is "safe to rerun"** means a rerun never fails or duplicates rows and keeps data users changed. `python -m app.cli.seed --reset` wipes and reloads. The rules report doesn't need it: it always computes on a fresh seed.
- **Seeded meetings' links:** the seed doesn't say which meeting solved an Issue or created a To-Do, so the seed script infers it from the team's meeting running at that time (`i6`, `t30` → `mt2`; `i7`, `t20` → `mt1`).
- **Rules report Rocks** are the current quarter's (quarter of today in company time), matching the Team page.
- **Timestamps after `APP_NOW`** are used as recorded: running the report at a date earlier than the seed's now still counts later `done_at` / `solved_at` values. Other dates are assumed to be later than the seed's now.
- **A score in the current week** gets a real on/off-track status; `pending` is only for a missing score in the current week.
- **Issue order tiebreak:** equal priority and equal `created_at` fall back to id order, so the list is always deterministic.
- **Sign-in** is a seeded user switcher (allowed by the brief): pick a user, get a signed bearer token.
- **Make it an Issue** only creates an Issue for an off-track cell; on any cell it returns the existing unsolved Issue if there is one (200), and refuses otherwise (409).
- **Solved Issues can still get To-Dos**, since a team may solve first and add the follow-up after.
- **Score edits** are limited to the 13 weeks shown on the Scorecard, up to the current week.
- **Meetings:** the facilitator can move to any section, forwards or back. Choosing the current section again doesn't reset its timer.
- **Joining** a meeting is explicit (the meeting page joins on load); attendance isn't removed when someone closes the tab.
- **Ratings** open in Conclude, for attending Admins and Team Members, until the end. **End** first moves to Conclude and pops up a 10-star rating for them; the facilitator sees who has rated, then ends or keeps going. `POST …/end` still ends directly.
- **Meeting clock:** `APP_NOW` is fixed, so meeting times (section start, end, the timer) run on a per-meeting clock that starts at `APP_NOW` and moves at real speed. Rules always use `APP_NOW`.
- **Summary Measurable statuses** are for the last closed week at the meeting's start, recorded when the meeting ends.

## Known limitations

- **One company.** Supporting 1,000 means a shared schema with `company_id` on every table, enforced by Postgres row-level security. The design is in [`docs/scaling.md`](docs/scaling.md).
- **Sign-in is a demo:** no passwords, tokens don't expire, and the browser keeps the token in `localStorage` (a real app would use an httpOnly cookie).
- **Team isolation is enforced in the API layer**, and tests prove it, but not by Postgres row-level security as well (`docs/decisions.md` §2).
- **Last write wins** for scores and Issue priority. Lost-update protection is a bonus item I didn't build.
- **A new meeting appears on other team pages within 15 s, not instantly.** Only the meeting page holds a live connection; other pages poll for a running meeting, so a teammate who's already signed in may see "Start meeting" until the next check. Clicking it then shows "A meeting is already running", and the next check takes them into the meeting. A refresh fixes it at once. Later: recheck when the window regains focus, or push meeting starts to every team page.
- **Attendance isn't presence:** joining is recorded, but closing the tab doesn't remove you.
- **Meeting times** run at real speed from `APP_NOW`, so two meetings started under the same `APP_NOW` overlap in time.
- **Summaries are fixed by convention:** nothing updates the snapshot table, but no trigger forbids it.
- **No meeting history page** (out of scope). Past summaries open by URL (`/teams/{team}/meetings/{id}`) and through the API.
- **The end-to-end test runs Chromium only**, and the layout was checked mostly at desktop widths.

## AI tools

- **Claude Code** (Anthropic's coding agent) was used throughout for code, tests and docs.
- **The design decisions and the structure are mine:** the data model, API shape, real-time approach, duplicate guard, summary snapshots and the layered folder layout.
- **`CLAUDE.md`**, the rules Claude Code worked within, was written by Claude Code and approved by me.
- **Feature plans** (`docs/features/<name>/plan.md`) were drafted by Claude Code before any code. I verified and updated each one, and the plan was the reference for its feature.
- I reviewed every change and ran the tests and the app before committing.
