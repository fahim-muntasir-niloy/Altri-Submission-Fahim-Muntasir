# Meeting API (Level 10 Meeting)

## Goal

Backend for the Meeting page (brief 2.5): start a meeting (caller becomes facilitator), join, advance sections, rate in Conclude, end, and read the summary, for live meetings and the 2 seeded ones. Real-time sync over WebSocket: everyone sees the same section and timer, and changes reach all attendees within about a second. Late joins, refreshes and reconnects get the current state.

Out of scope: frontend, facilitator handoff, meeting history page, bonus items.

## Approach and decisions

### Data
- **`meeting` already holds the state:** `section`, `section_started_at`, `facilitator_id`, `ended_at`. The partial unique index keeps one active meeting per team.
- **Summary snapshot** (decisions.md §5): new table `meeting_summary` written in the same transaction that ends the meeting. Columns mirror the rules report: `scorecard_week`, `measurable_status` (jsonb), `issues_solved`, `todos_created`, `attendee_ids` (text[]), `rating` (numeric, null if no one rated). The summary API reads only this row, so later edits to scores, Issues or To-Dos don't change a past summary. Names (titles, users) are joined at read time; they can't be edited in this app.
- **Seeded meetings** get their snapshot from the seed script.
- **One summary function:** `rules/meetings.py::summarize_meeting` (pure) builds the summary from facts. The end-meeting service, the seed script and the rules report all call it.

### REST (writes and reads)
| Method | Path | Who |
|---|---|---|
| POST | `/teams/{t}/meetings` | Admin/Team Member; becomes facilitator; 409 if one is active |
| GET | `/teams/{t}/meetings/active` | team read; 404 if none |
| GET | `/teams/{t}/meetings/{id}` | team read |
| POST | `/teams/{t}/meetings/{id}/attendees` | team read (Observers can join); idempotent |
| PATCH | `/teams/{t}/meetings/{id}` `{section}` | facilitator only; same section is a no-op (timer not reset) |
| PUT | `/teams/{t}/meetings/{id}/ratings/me` `{rating}` | attending Admin/Team Member, active meeting, Conclude only |
| POST | `/teams/{t}/meetings/{id}/end` | facilitator only; writes the snapshot |
| GET | `/teams/{t}/meetings/{id}/summary` | team read; 409 while active |

- **Meeting state** (`MeetingOut`): ids, facilitator, `section`, `section_started_at`, `server_now`, agenda (section + minutes), attendees, ratings, To-Dos created and Issues solved so far. `server_now` lets clients correct for clock skew: `elapsed = server_now - section_started_at + (client time since received)`. Over time is `elapsed > minutes`; sections never auto-advance.
- **Facilitator checks** are a conditional `UPDATE … WHERE facilitator_id = :user AND ended_at IS NULL`, so a double click or a race between "advance" and "end" can't corrupt state.

### Real-time
- **Transport:** one WebSocket per open meeting page: `/teams/{t}/meetings/{id}/ws?token=…` (browsers can't set headers on WebSockets, so the token goes in the query). Same team check as REST; close codes 4401/4403/4404.
- **On connect** the server sends the full meeting state. After that, two message types: `{"type": "meeting", "meeting": MeetingOut}` (full state, fresh `server_now`) and `{"type": "invalidate", "keys": [...]}` (clients refetch those queries: `scorecard`, `issues`, `todos`).
- **Fan-out through Postgres `NOTIFY`:** every write publishes a small event (`team_id`, `keys`, `meeting_id`) with `pg_notify` inside its transaction, so an event is only sent if the change commits. One listener per app process (`LISTEN`, started in the lifespan) passes events to an in-process hub, which loads the meeting state once and sends it to that meeting's sockets. Works across several backend processes; no in-process locks.
- **Recovery:** if the listener loses its connection it reconnects and tells every socket to resync (full state + invalidate all). Clients that reconnect get the full state on connect.
- **Team data writes** (scores, Issues, To-Dos) publish invalidations, so the Scorecard and IDS sections stay in sync inside the meeting.

### Code layout
`schemas/meetings.py`, `services/meetings.py`, `routers/meetings.py` (REST), `routers/meeting_socket.py` (WS), `realtime/events.py` (publish), `realtime/hub.py` (sockets per meeting), `realtime/listener.py` (LISTEN loop). `dependencies/access.py` gains a plain `resolve_team_access` so the socket uses the same check.

### Dependencies
- `websockets`: WebSocket protocol support for uvicorn (added by the developer).

## Todos

- [x] `summarize_meeting` rule + tests; rules report uses it (output unchanged)
- [x] `meeting_summary` migration + model; seed writes seeded snapshots
- [x] Meeting REST: schemas, service, router, tests (start/409, join, advance by facilitator only, rating rules, end + snapshot, summary of seeded meetings, auth)
- [x] Realtime: events, hub, listener, WS route; services publish events; tests (state on connect, follow on advance, invalidation, auth on socket)
- [x] decisions.md §3/§5, README assumptions, CLAUDE.md

## Open questions and assumptions

- **Facilitator can move to any section**, forwards or back ("advances … at any time"). Setting the current section again is a no-op.
- **Joining is explicit** (`POST …/attendees`); the meeting page calls it on load. Attendance is never removed when a socket closes.
- **Rating only in Conclude**, while the meeting is active; changing it is an upsert.
- **Ending is allowed from any section.** Ratings submitted before the end are what count.
- **Summary "Measurable statuses"** are for the last closed week relative to the meeting start, computed when the meeting ends.
