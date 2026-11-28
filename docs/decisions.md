# Decision Record

The five decisions in brief 2.8, plus time handling, which they all depend on.

## 0. Time

UTC `timestamptz` for instants. Weeks, quarters, "today" and due dates are computed in `America/Chicago` with `zoneinfo`. Business "now" is only `APP_NOW`. **Why:** `2026-11-09T03:00Z` is Sunday 9 PM in Chicago, so it belongs to the week of Nov 2. A UTC week, or a fixed offset across the Nov 1 DST change, gets it wrong. **Tradeoff:** one time zone per deployment.

## 1. Data model

- One table per entity, with seed ids (`u1`, `t12`) kept as keys, because the rules report uses them.
- **Links:** an Issue's source is `source_measurable_id` + `source_week_start` (both or neither, by CHECK). A To-Do points to its Issue through `source_issue_id`. Issues and To-Dos record the meeting that solved or created them, so summaries are exact, not guessed from timestamps.
- **The database enforces integrity:** composite FKs `(…_id, team_id)` keep links inside one team, ratings need an attendee row, and CHECKs cover enums, priority, rating range, Monday weeks and solve notes.
- Derived values are never stored. Pure functions in `app/rules/` compute them for the API and the rules report alike.
- **Tradeoff:** typed source columns over a generic `source_type`/`source_id`. New source kinds need new columns, but every link gets a real FK and a simple unique index (§4).

## 2. API

- REST nested under the team (`/teams/{team_id}/scorecard`, `…/issues`, `…/meetings`). Actions are sub-resources, such as `POST …/weeks/{week}/issue` and `…/issues/{id}/solve`.
- Pydantic models reject unknown fields, every error has one shape `{"error": {"code", "message"}}`, and the OpenAPI docs are at `/docs`.
- **Authorization:** one dependency returns a `TeamAccess` (user and team), whose write variant also refuses Observers. Every service function takes it and filters by team, so an id guessed from another team finds nothing.
- **Tradeoff:** longer URLs, but the team boundary is in every route. Postgres row-level security would be a second barrier. It's left out because pooled connections and long-lived sockets make per-transaction user context fragile, and it's the next hardening step.

## 3. Real-time meetings

- **Transport:** a WebSocket per open meeting page. REST does every write, and the socket only pushes.
- **Ownership:** the meeting row holds the section, when it started and the wrap-up flag. Messages carry `server_now`, so browsers time sections without their own clocks. Facilitator actions are conditional `UPDATE`s, so double clicks and races are harmless, and nothing advances on its own.
- **Clock:** `APP_NOW` is fixed, so each meeting stores its real start time and runs its own clock from `APP_NOW` at real speed. Rules never read it. Because it lives in the row, it survives restarts and agrees across processes.
- **Fan-out:** writes call `pg_notify` inside their transaction, so only committed changes are sent. A `LISTEN` per backend process pushes the full state plus refetch hints, in about 15 ms locally.
- **Recovery:** every connect gets the full state, and the listener reconnects and resyncs itself.
- **Ending:** End moves to Conclude and asks every attendee for stars, and then the facilitator ends. Ending locks the row, so late ratings and To-Dos either land before the summary or see the meeting as ended.
- **Tradeoff:** full state over event deltas. It's simpler and heals after any gap, at the cost of extra reads. WebSocket over SSE leaves room for presence later.

## 4. Make it an Issue without duplicates

A partial unique index on `(source_measurable_id, source_week_start) WHERE solved_at IS NULL`, then `INSERT … ON CONFLICT DO NOTHING`. If nothing is inserted, the existing Issue is returned (201 for new, 200 for existing). The database settles the race across workers, which an in-process lock can't. A concurrency test confirms that one Issue comes back.

## 5. Keeping past summaries unchanged

Ending writes a `meeting_summary` snapshot in the same transaction: the week reviewed, statuses, Issues solved, To-Dos created, attendees and the rating. The API reads only the snapshot, so later edits can't rewrite history. One pure function builds it for live meetings, the seeded ones and the rules report. **Tradeoff:** duplicated data that won't show later corrections, which is the point. A trigger rejecting `UPDATE` would enforce it.
