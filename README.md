# Altri take-home: team meetings tracker

## Assumptions

- **Seed is "safe to rerun"** means a rerun never fails or duplicates rows and keeps data users changed. `python -m app.cli.seed --reset` wipes and reloads for the fresh state the rules report is graded on.
- **Seeded meetings' links:** the seed doesn't say which meeting solved an Issue or created a To-Do, so the seed script infers it from the team's meeting running at that time (`i6`, `t30` → `mt2`; `i7`, `t20` → `mt1`).
- **Rules report Rocks** are the current quarter's (quarter of today in company time), matching the Team page.
- **Timestamps after `APP_NOW`** are used as recorded: running the report at a date earlier than the seed's now still counts later `done_at` / `solved_at` values. Other dates are assumed to be later than the seed's now.
- **A score in the current week** gets a real on/off-track status; `pending` is only for a missing score in the current week.
- **Issue order tiebreak:** equal priority and equal `created_at` fall back to id order, so the list is always deterministic.
- **Sign-in** is a seeded user switcher (allowed by the brief): pick a user, get a signed bearer token. No passwords.
- **Make it an Issue** only creates an Issue for an off-track cell; on any cell it returns the existing unsolved Issue if there is one (200), and refuses otherwise (409).
- **Solved Issues can still get To-Dos**, since a team may solve first and add the follow-up after.
- **Score edits** are limited to the 13 weeks shown on the Scorecard, up to the current week.
