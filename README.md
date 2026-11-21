# Altri take-home: team meetings tracker

## Assumptions

- **Seed is "safe to rerun"** means a rerun never fails or duplicates rows and keeps data users changed. `python -m app.seed --reset` wipes and reloads for the fresh state the rules report is graded on.
- **Seeded meetings' links:** the seed doesn't say which meeting solved an Issue or created a To-Do, so the seed script infers it from the team's meeting running at that time (`i6`, `t30` → `mt2`; `i7`, `t20` → `mt1`).
