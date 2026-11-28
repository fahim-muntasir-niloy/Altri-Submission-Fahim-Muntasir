# Decision Record

Covers brief 2.8. Each entry gives the decision, the alternatives and the tradeoff. Status: **proposed**. Update an entry when the build changes it.

## 0. Time: store in UTC, compute in company time

- **Decision:** every instant (`created_at`, `done_at`, `solved_at`, meeting times) is `timestamptz` in UTC. Every calendar concept (week, quarter, "today", `due_date`) is computed in `America/Chicago` with `zoneinfo`. `week_start` and `due_date` are a plain `date`. "Now" comes only from `APP_NOW` through `clock.now()`.
- **Why not UTC for everything:** the rules are defined on Chicago calendar days. A To-Do done at `2026-11-09T03:00Z` is Sunday 9 PM in Chicago, so it counts for the week of Nov 2, while a UTC week would put it in the week of Nov 9. The seed puts records minutes from week boundaries on purpose, and the 13-week window crosses the Nov 1 DST change, so a fixed −6h offset would also be wrong.
- **Tradeoff:** one company time zone is hardcoded as config. Multi-time-zone companies would need the zone per company passed into the rule functions (they already take it as a parameter).

## 1. Data model

- **Entities:** `company`, `team`, `app_user` (one company-wide `role`), `membership` (user × team), `measurable` (goal type + `goal_value` or `goal_min`/`goal_max`), `score` (PK measurable × `week_start`), `rock`, `milestone`, `issue`, `todo`, `meeting`, `meeting_attendee`, `meeting_rating`. `meeting_summary` comes with the meeting feature (§5).
- **Ids:** seed ids (`u1`, `m1`, `t12`) are kept as text primary keys, because the rules report is keyed by them. Rows users create (`issue`, `todo`, `meeting`) get a DB default of prefix + uuid hex (`i_3f2a…`), which can't collide with seed ids.
- **Issue → source:** nullable `source_measurable_id` + `source_week_start` columns with a CHECK that both are set or both are null, not a JSON column. That keeps an FK to `measurable` and allows the partial unique index in §4.
- **To-Do → Issue:** nullable `source_issue_id`. Issues store `solved_in_meeting_id` and To-Dos `created_in_meeting_id`, which makes summaries exact rather than inferred from timestamps. The seed has no such links, so the seed script infers them once from each meeting's time window.
- **Same-team links in the DB:** composite FKs such as `(source_measurable_id, team_id) → measurable(id, team_id)` stop an Issue pointing at another team's Measurable, or a To-Do at another team's Issue or meeting. Ratings have a composite FK to `meeting_attendee`, so only attendees can rate.
- **Other DB checks:** role, status and section enums; goal shape; priority 1–5; rating 1–10; Monday-only `week_start`; non-blank titles; a solved Issue needs a note; an active meeting needs a section.
- **Owners** are a plain FK to `app_user`, not to `membership`: Admins act in teams they aren't members of, so "owner is an Admin or Team Member of this team" is an API rule.
- **Numbers** are `numeric` and loaded as `Decimal`, so goal boundaries compare exactly.
- **Derived values are not stored:** Measurable status, completion rate, Rock status and progress, and Issue order are computed by the pure functions in `app/rules/`.
- **Tradeoff:** typed source columns mean adding Rock or To-Do sources (bonus) needs new nullable columns instead of a generic `source_type`/`source_id`. In exchange, real FKs and a simple unique index.

## 2. API design

- REST, resource-oriented, nested under the team for team-scoped data: `/teams/{team_id}/scorecard?weeks=13`, `/teams/{team_id}/issues`, `/teams/{team_id}/todos`, `/teams/{team_id}/rocks`, `/teams/{team_id}/meetings`, `/meetings/{id}/summary`. Actions that aren't plain updates are sub-resources: `POST .../measurables/{id}/weeks/{week}/issue` (Make it an Issue), `POST /issues/{id}/solve`.
- **Sign-in:** the brief allows a seeded user switcher, so `POST /auth/login {user_id}` returns a bearer token `<user_id>.<hmac>` signed with `SECRET_KEY`. Every request proves its user the same way, and the meeting WebSocket can reuse it. Tradeoff: no expiry or revocation.
- **Authorization through `TeamAccess`:** one FastAPI dependency resolves the user, checks team membership (Admins: any team) and returns a `TeamAccess` (user, team); `TeamWrite` also refuses Observers. A team the user can't open returns 403 whether or not it exists, so ids can't be probed. Every data-access function takes a `TeamAccess` and filters by its `team_id`, so a query can't run without a passed check, and a guessed id from another team finds nothing.
- **Not RLS, for now:** Postgres row-level security would be a second barrier if a route missed a check. Left out because the app would need its own non-superuser login (superusers like `postgres` always skip RLS), every transaction would need `SET LOCAL app.user_id`, which is fragile with pooled connections and long-lived WebSockets, and every table would need read and write policies and their own tests. It's the next hardening step: start with read-only team-isolation policies on tables that have `team_id`.
- Pydantic v2 models for every request and response (`extra="forbid"`), one error shape `{ "error": { "code", "message" } }`, OpenAPI generated from the code and used to type the frontend client.
- **Tradeoff:** nesting under the team makes authorization explicit in the URL but makes URLs longer. Responses return computed fields (status, overdue) so the frontend never re-implements rules.

## 3. Real-time meetings

- **Transport:** one WebSocket per open meeting page (`/teams/{t}/meetings/{id}/ws?token=…`; browsers can't set headers on a WebSocket, so the token goes in the query). REST does every write; the socket only pushes. Same team check as REST, closing with 4401/4403/4404.
- **State ownership:** the `meeting` row holds `section` and `section_started_at`. Every state message carries `server_now`, so clients compute elapsed time corrected for clock skew. **Meeting clock:** `APP_NOW` is fixed, so it can't time a section. Each meeting stores `real_started_at` (system time at start), and its clock is `started_at + (real now − real_started_at)`: it starts at `APP_NOW`, runs at real speed and stops at `ended_at`. Business rules never see it. The anchor lives in the row, so it survives restarts and agrees across backend processes. Tradeoff: two meetings started under the same `APP_NOW` overlap in time. No server tick, and a section never auto-advances. Facilitator actions are conditional `UPDATE`s (`WHERE facilitator_id = :me AND ended_at IS NULL`), so double clicks and advance-vs-end races can't corrupt state.
- **Fan-out:** each write calls `pg_notify` inside its transaction, so an event goes out only if the change commits. One `LISTEN` connection per backend process feeds an in-process hub, which loads the meeting state once and pushes it to that meeting's sockets (`{"type": "meeting"}`), and tells clients which queries to refetch (`{"type": "invalidate", "keys": [...]}`) for Scorecard, Issue and To-Do changes. Works with several backend processes. Measured locally: ~15 ms from REST call to the other browser.
- **Recovery:** on connect the server sends the full state. If the listener loses its connection it reconnects and resyncs every socket. A client that reconnects gets the full state again, so a missed message is repaired by the next one or by reconnecting.
- **Wrap-up before End:** End meeting first sets `wrapping_up_at` and moves to Conclude, so every attendee's browser gets a rating popup through the same state push as a section change. The facilitator then ends it or cancels. Holding it in the meeting row rather than as a socket message means late joins and refreshes see the popup too.
- **Ending vs. late writes:** ending takes the meeting row's write lock. Ratings, joins, solved Issues and new To-Dos take a share lock on it, so each either lands before the summary is taken or sees the meeting as ended.
- **Tradeoff:** chose WebSocket over SSE for future presence and one bidirectional channel, and full state + refetch over event sourcing, because it's simpler and correct after any gap, at the cost of a few extra reads.

## 4. Make it an Issue without duplicates

- Partial unique index on `issue (source_measurable_id, source_week_start) WHERE solved_at IS NULL`.
- The handler runs `INSERT … ON CONFLICT DO NOTHING RETURNING *`. If no row comes back, it selects the existing unsolved Issue and returns it (`200`, versus `201` for a new one).
- **Why:** the database settles the race, so it works across processes. An app-level check-then-insert or an in-process lock would fail with two workers.
- **Tradeoff:** a second Issue is allowed once the first is solved, which is the intended behaviour.

## 5. Keeping past meeting summaries unchanged

- When a meeting ends, the same transaction writes a `meeting_summary` row: the reviewed week, each Measurable's status, Issues solved, To-Dos created, attendees and the rating. Nothing updates it afterwards. The summary API reads only this row and never recomputes, so a later score fix or reopened To-Do can't change what a past meeting says. Names are joined at read time; titles and names can't be edited in this app.
- One pure function (`rules/meetings.py::summarize_meeting`) builds the summary for the end-of-meeting snapshot, the seed script (snapshots for the 2 seeded meetings) and the rules report, so they can't disagree. A test checks the seeded snapshots against the report.
- **Tradeoff:** the snapshot duplicates data and won't show later corrections. That is the point: a summary records what the team saw at the time. A DB trigger rejecting `UPDATE` on the table would make this enforced rather than conventional; editing a summary on purpose would need a new versioned row. Both are out of scope.
