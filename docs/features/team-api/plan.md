# Team page API

## Goal

REST API for everything on the Team page (brief 2.5): sign-in as a seeded user, team switcher, Scorecard (read, edit score, Make it an Issue), Issues (list, create, set priority, solve, add To-Do), To-Dos (list, completion, mark done/undo), Rocks (read). Authorization enforced on the server through `TeamAccess`, and the three API tests the brief requires.

Out of scope here: meeting endpoints and WebSocket (next feature), bonus items (lost-update protection, audit trail).

## Approach and decisions

- **Sign-in:** `POST /auth/login {user_id}` returns a bearer token `"<user_id>.<hmac-sha256>"` signed with `SECRET_KEY` (stdlib `hmac`, no new dependency). The brief allows a seeded user switcher, so there's no password; the token still means every request proves who it is the same way, and the WebSocket can reuse it. Tradeoff: no expiry or revocation; acceptable for a seeded demo.
- **`TeamAccess`** (`app/dependencies/access.py`, dataclass in `app/services/access.py`): dependency resolves the user from the token (401 if missing/invalid), then the team from the path. Admins: any existing team (404 if it doesn't exist). Others: must be a member, else **403 for both "not yours" and "doesn't exist"**, so ids can't be probed. `TeamWrite` additionally refuses Observers (403).
- **Layout:** routers (`app/routers/`), dependencies (`app/dependencies/`), services (`app/services/`), schemas (`app/schemas/`), helpers (`app/utils/`), one file per domain in each (CLAUDE.md, Code organization).
- **Data access** (`app/services/`): every function takes a `TeamAccess` and filters by its `team_id`. An id from another team is simply not found (404).
- **Engine lifecycle:** the async engine is created in the app lifespan and disposed on shutdown (`app.state`), not cached globally, so each test client gets a clean pool on its own event loop.
- **Errors:** one shape `{"error": {"code", "message"}}` for our errors, `HTTPException`, and request validation (422 `validation_error`). Every router declares its error responses so OpenAPI shows them.
- **Validation:** request models use `extra="forbid"`; titles stripped, 1–200 chars; notes 1–2000; priority 1–5 or null; score must be finite.
- **Numbers:** scores and goals are `Decimal` inside, serialized as JSON numbers.
- **Make it an Issue:** if an unsolved Issue exists for (measurable, week) return it (200). Else, only an off-track cell may create one: `INSERT … ON CONFLICT (partial unique index) DO NOTHING RETURNING`, and on conflict select the winner (200); a new one is 201. Not off track → 409.
- **Meeting links:** solving an Issue or adding a To-Do while the team has an active meeting sets `solved_in_meeting_id` / `created_in_meeting_id`.
- **Scores:** `PUT` upserts (last save wins), `DELETE` clears. Week must be a Monday inside the 13-week window, not after the current week.
- **To-Do owner:** a team member whose role is Admin or Team Member. Due date = today (company time) + 7 days.
- **Tests:** a separate `<db>_test` database, created and migrated by the test session, so tests never touch dev data. API tests reseed (committed) before each test.

## Endpoints

| Method | Path | Who |
|---|---|---|
| POST | `/auth/login` | anyone |
| GET | `/users` | anyone (for the sign-in switcher) |
| GET | `/me` | signed in |
| GET | `/teams/{team_id}` | team read |
| GET | `/teams/{team_id}/members` | team read |
| GET | `/teams/{team_id}/scorecard` | team read |
| PUT / DELETE | `/teams/{team_id}/measurables/{id}/scores/{week_start}` | team write |
| POST | `/teams/{team_id}/measurables/{id}/weeks/{week_start}/issue` | team write |
| GET | `/teams/{team_id}/issues?status=unsolved\|solved` | team read |
| POST | `/teams/{team_id}/issues` | team write |
| PATCH | `/teams/{team_id}/issues/{id}` (priority) | team write |
| POST | `/teams/{team_id}/issues/{id}/solve` | team write |
| POST | `/teams/{team_id}/issues/{id}/todos` | team write |
| GET | `/teams/{team_id}/todos` | team read |
| GET | `/teams/{team_id}/todos/completion` | team read |
| PATCH | `/teams/{team_id}/todos/{id}` (done) | team write |
| GET | `/teams/{team_id}/rocks` | team read |

## Todos

- [x] Errors, auth, `TeamAccess`, engine in lifespan
- [x] Services + routers for teams, scorecard, issues, todos, rocks
- [x] Split into layered folders (core, models, schemas, routers, dependencies, services, utils, cli)
- [x] Test database fixture
- [x] API tests: cross-team refused, guessed ids, Observer writes refused, concurrent Make it an Issue, validation, happy paths
- [x] decisions.md §2, CLAUDE.md commands, README assumptions

## Open questions and assumptions

- **Solved Issues can still get To-Dos:** in IDS a team may solve first and add the follow-up To-Do after.
- **To-Do list** returns all of the team's To-Dos; the page decides how to group done ones.
- **Owner of a Make it an Issue Issue** is the user who clicked, even an Admin who isn't a team member.
