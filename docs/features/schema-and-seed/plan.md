# Schema and seed

## Goal

Postgres schema for every entity in `seed/seed.json`, created by one Alembic migration, plus `python -m app.cli.seed` that loads the seed and is safe to rerun. A `backend/start.sh` that migrates, seeds and serves.

Out of scope: meeting summary snapshots (need the rules; added with the meeting feature), API routes, rules.

## Approach and decisions

- **Ids:** text primary keys so seed ids (`u1`, `t12`) are kept. Tables users create rows in (`issue`, `todo`, `meeting`) get a DB default of prefix + uuid hex, which can't collide with seed ids.
- **Integrity in the DB:** CHECKs for enums, goal shape, priority 1–5, rating 1–10, Monday-only `week_start`, non-blank titles, "solved needs a note", "ended after started". Partial unique indexes for one unsolved Issue per (measurable, week) and one active meeting per team.
- **Same-team links:** composite FKs `(source_measurable_id, team_id)`, `(source_issue_id, team_id)`, `(…_meeting_id, team_id)` so an Issue can't point at another team's Measurable and a To-Do can't point at another team's Issue. Nullable sources skip the check (MATCH SIMPLE).
- **Owners:** plain FK to `app_user`, not to `membership`. Admins can act in teams they aren't members of, so "owner is an Admin or Team Member of this team" stays an app rule.
- **Ratings** have a composite FK to `meeting_attendee`, so only attendees can rate.
- **Meeting links:** `issue.solved_in_meeting_id`, `todo.created_in_meeting_id`. The seed derives them from the meeting time window (same team, `started_at ≤ t ≤ ended_at`).
- **Seeded ended meetings** have `section` and `section_started_at` null. A CHECK requires both while a meeting is active.
- **Numbers:** `numeric` for goals and scores, loaded with `Decimal`, so boundary comparisons are exact.
- **Seed is safe to rerun:** default inserts missing seed rows with `ON CONFLICT DO NOTHING`, keeping anything users changed. `--reset` truncates every table first, giving the fresh database the rules report is graded on. The seed file is validated with strict Pydantic models first, so a format surprise fails loudly.

## Todos

- [x] ORM models with constraints, naming convention on metadata
- [x] Initial migration, reviewed by hand
- [x] Seed script with `--reset` and `--file`
- [x] Tests: seed loads expected counts, rerun is a no-op, key constraints reject bad rows
- [x] `backend/start.sh`
- [x] decisions.md §1 updated

## Assumptions

- "Safe to rerun" means rerunning never fails or duplicates, and doesn't wipe user data unless `--reset` is passed.
