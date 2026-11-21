# Business rules and rules report

## Goal

Every rule in brief 2.6 as a pure function in `backend/app/rules/` (no DB, no I/O, no clock), with boundary tests, and `python -m app.cli.rules_report` printing the JSON in `docs/project_rules.md`. The API will call the same functions later.

Out of scope: API routes, the meeting summary snapshot table (the report computes summaries for the two seeded meetings from data).

## Approach and decisions

- **Inputs are small frozen dataclasses** (`TodoFacts`, `IssueFacts`, `MilestoneFacts`, `Goal`), not ORM rows, so rules are trivial to test and the API and report map into the same types.
- **"Now" and "today" are parameters.** Rules never read the clock. The report passes `clock.now()` / `clock.today()`.
- **Weeks** (`rules/weeks.py`): a week is identified by its Monday in company time. A week's end is the next Monday 00:00 Chicago, used as an exclusive bound, which equals "Sunday 23:59:59 inclusive" and also handles sub-second timestamps. All conversions through `zoneinfo`, so the Nov 1 DST change is handled (t11 is done at Sun Nov 1 23:30 CST, which a fixed −5h offset would push into the next week).
- **Rounding** (`rules/rounding.py`): `Decimal` + `ROUND_HALF_UP`. Percentages are computed from integers as `Decimal(done * 100) / due`, so halves like 12.5 are exact.
- **90% target** compares the exact ratio with `Fraction(done, due) >= 9/10`, never the rounded percent.
- **Measurable status:** score present → compare with goal (boundaries on track), in any week. No score → `pending` for the current week, `off_track` for a closed week.
- **To-Do completion:** a To-Do belongs to the week containing its `due_date`. Done counts only if `done_at` is before the end of that week. Done early (an earlier week) counts.
- **Rock status:** recorded Complete → complete; recorded Off-track or any unfinished Milestone with `due_date < today` → off_track; else on_track. Complete is checked first.
- **Rock progress:** done ÷ total as a whole percent; no Milestones → 0, or 100 when Complete.
- **Issue order:** priority 5 → 1, then no priority; within a priority oldest `created_at` first; `id` as a final tiebreak so the order is always deterministic.
- **Meeting rating:** mean of submitted ratings to one decimal; none → `null`.
- **Meeting `scorecard_week`:** the last closed week relative to the meeting's `started_at`. Its Measurable statuses are computed as of that meeting (so a missing score in that week is off track).
- **Report data access:** `app/cli/rules_report.py` reads with one sync connection and maps rows into the rule types. JSON keys sorted for stable diffs; `issue_order` keeps rule order.

## Todos

- [x] `rules/weeks.py`, `rules/rounding.py`
- [x] `rules/measurables.py`, `rules/todos.py`, `rules/rocks.py`, `rules/issues.py`, `rules/meetings.py`
- [x] Boundary tests for each rule
- [x] `app/cli/rules_report.py` + `rules_report.json` committed
- [x] Report tests: hand-checked values at default `APP_NOW`, snapshot equality, and a run at another `APP_NOW`

## Open questions and assumptions

- **Which Rocks the report includes:** the current quarter's Rocks (quarter of today in company time), matching the Team page. At the default `APP_NOW` that's all seeded Rocks (2026-Q4).
- **Timestamps after `APP_NOW`:** data is used as is. If the report is run at a date earlier than some seeded `done_at`/`solved_at`, those still count as done/solved. The graders' other dates are assumed to be later than the seed's now.
- **Current-week scores:** a score in the current week gets a real status (not `pending`); `pending` is only for a missing score.
