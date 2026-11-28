# Meeting page (Level 10 Meeting, frontend)

## Goal

The Meeting page from brief 2.5, on top of the finished Meeting API (`docs/features/meeting-api/plan.md`):

- An Admin or Team Member starts the team's meeting and becomes the facilitator; teammates join from their own browsers.
- Everyone sees the same section and the same timer; the facilitator moves between Scorecard (5 min), IDS (60 min) and Conclude (10 min) and ends the meeting.
- Scorecard and IDS reuse the Team page sections with all their actions; Conclude shows the meeting's new To-Dos and ratings, and attending Admins and Team Members rate 1–10.
- When it ends, attendees see the summary. Late joins, refreshes and reconnects show the current state.
- One Playwright test with two browsers: the facilitator advances, the second browser follows.

Out of scope: a meeting history page (brief), facilitator handoff (brief), sound/notifications, auto-advance (never: the brief says sections don't advance on their own), anything in Bonus.

## Approach

### Routes

| Route | Shows |
|---|---|
| `/teams/[t]/meeting` | Entry. A running meeting → redirect to it. None → "Start meeting" (Admins, Team Members) or "No meeting running" (Observers). |
| `/teams/[t]/meetings/[id]` | The live meeting; once it has ended, its summary. Also works for the 2 seeded meetings (summary only), by URL. |

- **Sidebar:** a "Meeting" item under the team's pages, with a "Live" badge while the team has a running meeting.
- **Overview:** a "Start meeting" / "Join meeting" button next to the team name.
- The "Live" badge reads `GET …/meetings/active` (404 = none) with a 15 s refetch. Team pages have no socket, so this is the cheap way to notice a meeting someone else started. A socket per team page would be more live but is not worth it for a badge.

### Data layer (`lib/api/meetings.ts`, `hooks/use-meeting.ts`)

- **Typed client** for every route in the Meeting API: start, active, get, join, set section, rate, end, summary. Types mirror `MeetingOut` / `MeetingSummaryOut`.
- **Query keys:** `[...teamKey(t), "meetings", "active"]`, `[...teamKey(t), "meetings", id]`, `[..., id, "summary"]`.
- **Mutations** (start, join, section, rate, end) put the returned `MeetingOut` straight into the meeting query, so the person who clicked sees the change at once. Everyone else gets it from the socket.
- **`useMeetingSocket(teamId, meetingId)`:**
  - **Connect:** opens `ws(s)://…/teams/{t}/meetings/{id}/ws?token=…`.
  - **`{"type":"meeting"}`:** `setQueryData` on the meeting query, and records the local monotonic receive time (`performance.now()`) next to it, for the timer.
  - **`{"type":"invalidate","keys":[…]}`:** invalidates `[...teamKey(t), key]` for each key (`scorecard`, `issues`, `todos`). The server's keys already match our query-key prefixes, so the Scorecard and Issues sections refetch when a teammate edits.
  - **Reconnect:** with backoff (1 s, 2 s, 4 s … max 10 s). The server sends the full state on every connect, so a reconnect needs no extra fetch.
  - **Close codes:** 4401 → sign-in page; 4403 / 4404 → stop and show the no-access / not-found state; anything else → reconnect.
  - **Status:** exposes `connecting | live | reconnecting`; the page shows a small "Reconnecting…" pill when not live.
- **Joining:** the page calls `POST …/attendees` once on load (idempotent), then opens the socket.

### Timer (server-owned)

- **Computing elapsed:** `elapsed = (server_now − section_started_at) + (performance.now() − receivedAt)`, re-rendered every second. Both timestamps come from the server, so a wrong client clock doesn't matter. The only local clock is the monotonic time since the last message. This respects the CLAUDE.md rule against `Date.now()` / `new Date()` for business logic.
- **Over time:** shows when `elapsed > minutes`, as red "+03:12 over". The section stays where it is. Comparing a server-given duration with a server-given limit is display, not a business rule, so it lives in the component.
- **Every new state resets the base,** so drift can't build up over a 60-minute IDS.

### Layout (readable under time pressure)

- **Top band (sticky):**
  - The agenda as three steps (name + minutes; done steps ticked, the current one highlighted).
  - The section timer, large (Sen digits, ~64px), with "of 5:00" under it.
  - Attendees as an avatar stack with a count. The facilitator is marked; hovering shows names.
  - **Facilitator only:** "Previous" / "Next section" buttons and "End meeting".
  - **Everyone else:** "Facilitated by …".
- **Body:** only the current section.
  - **Scorecard:** the existing `ScorecardCard` (inline edit, Make it an Issue).
  - **IDS:** the existing `IssuesCard` (solve, priority, + To-Do), plus the To-Dos created in this meeting so far, in a narrow side column.
  - **Conclude:** the meeting's new To-Dos (recap), then ratings. You can rate if you're an attending Admin or Team Member: a 1–10 toggle group that you can change until the end. Each attendee shows rated/not yet. The average is not computed here; the summary returns the rating.
- **End meeting:** starts the wrap-up, where everyone is asked for stars and the facilitator confirms the end (see `docs/features/meeting-wrap-up/plan.md`; this replaced the `AlertDialog` confirm). After it ends, every browser switches to the summary when the socket sends `ended_at`.
- **Summary view:**
  - Measurable statuses for `scorecard_week` (the existing status badges).
  - Issues solved and To-Dos created (owner, due date).
  - Attendees.
  - The rating, or "No ratings" if no one rated.
- **Observers** can join and see everything, without rating or facilitator controls. The section components already hide their write actions; the server refuses writes regardless.

### Components (`components/meeting/`)

- `meeting-entry` (start/redirect)
- `meeting-room` (live page)
- `meeting-header` (agenda, timer, attendees, controls)
- `agenda-steps`
- `section-timer`
- `attendee-stack`
- `facilitator-controls`; `wrap-up-dialog` (stars + end confirm), `star-rating`, `rating-list`
- `conclude-section`
- `rating-picker`
- `meeting-todos` (new To-Dos list, used in IDS and Conclude)
- `meeting-summary`
- `connection-pill`

Pages under `app/teams/[teamId]/meeting/` and `app/teams/[teamId]/meetings/[meetingId]/`, thin like the others.

### E2E (`frontend/e2e/`)

- **The test:** `meeting-sync.spec.ts`, using two browser contexts.
  1. Facilitator (an Admin) and a Team Member on the same team each sign in through the picker.
  2. The facilitator starts the meeting; the member opens the meeting page.
  3. Both show Scorecard.
  4. The facilitator clicks Next; the member's page shows IDS within 2 s.
  5. The facilitator advances to Conclude; the member follows.
  6. The facilitator clicks End: the member gets the star popup and rates; the facilitator sees "1 of 2 rated", rates and ends.
  7. Both show the summary with the average rating.
- **Config:** `trace: "retain-on-failure"`. Base URLs come from env (`E2E_BASE_URL`, default `http://localhost:3000`).
- **Fixture and clock:** the test expects the stack on a fresh seed with the default `APP_NOW` (README note: `SEED_RESET=1 docker compose up`). It asserts on section names and controls, never on timer values, so it doesn't depend on wall-clock time. It ends its own meeting, and before starting it ends any meeting a crashed run left open (through the API, signing in as that meeting's facilitator), so it reruns without a reseed.
- **Failure artifact:** commit one trace from a deliberately failing run, per brief §4.

### Dependencies

- `@playwright/test`: required by the brief for the two-browser test.
- shadcn `alert-dialog` and `toggle-group`: generated components, no new runtime packages beyond what shadcn pulls in. (The wrap-up later replaced both on the meeting page with a `dialog` and star rating.)

### Tradeoffs

- **Socket only on the meeting page:** other pages poll the active-meeting badge. That keeps one socket per open meeting, as the server expects, at the cost of a badge that is up to 15 s late.
- **Reuse the Team page section components** instead of meeting-specific copies. Edits behave the same everywhere, and the sockets' invalidations keep them fresh. The meeting page can't restyle them freely, but it doesn't need to.
- **One page for the live meeting and its summary:** a refresh after the end lands on the summary, with no extra route. It also covers the seeded meetings, which are ended and have no meeting history page.

## Todos

- [x] Plan
- [x] API client + types; hooks: active, meeting, summary, mutations
- [x] `useMeetingSocket`: state into the cache, invalidations, reconnect with backoff, close codes, status
- [x] Entry route + sidebar "Meeting" item with Live badge + Overview start/join button
- [x] Meeting room: header (agenda steps, timer, attendees, facilitator controls, end dialog)
- [x] Sections: Scorecard / IDS (+ new To-Dos) / Conclude (recap + rating)
- [x] Summary view (live end + seeded meetings)
- [x] Observer and no-access states; reconnect pill
- [x] Playwright: install, config, two-browser sync test, failure trace committed (`e2e/artifacts/failed-follow-trace.zip`)
- [x] Check in two browsers: start, join late, refresh mid-meeting (facilitator too), over time display, Observer, light/dark, phone width (agenda step names were cut off at 375 px; icons now hide below `sm`)
- [x] decisions.md §3 (meeting clock), README (how to run e2e, fixture/clock note), CLAUDE.md folders

## Notes

- **Checked by hand** (one browser plus API calls as the second user; the backend only allows the `localhost:3000` origin):
  - start;
  - a join appearing live;
  - Next moving the facilitator's page;
  - the API advancing a member's page within a second;
  - rating;
  - end switching the member to the summary;
  - the Live badge clearing.
- **Meeting clock (was a blocker, fixed):** with `APP_NOW` fixed, every meeting timestamp was the same instant, so a refresh restarted the timer at 0:00 and two browsers disagreed. Now each meeting stores `real_started_at`, and its clock is `started_at + (real now − real_started_at)` (`rules.meetings.meeting_now`). `section_started_at`, `ended_at` and `server_now` come from it; business rules keep the fixed `APP_NOW`. The frontend contract didn't change. API tests freeze the real clock and advance it.
- **Entry card** lists the sections without minutes; the minutes come only from the server's agenda.

## Open questions and assumptions

- **Meeting clock (decided):** a meeting's clock starts at `APP_NOW` and runs at real speed; it stops at `ended_at`. Assumption: two meetings started under the same `APP_NOW` can overlap in time; nothing relies on meetings not overlapping, since links use `solved_in_meeting_id` / `created_in_meeting_id`.

- **Where to start a meeting?** The sidebar "Meeting" item and an Overview button. Both go to the entry route, which starts or joins.
- **Who sees "Start"?** Admins and Team Members. Observers see "No meeting running" and can join one that is.
- **Does opening the page join you?** Yes. The brief says teammates "join from their own browsers", and attendance is what the summary lists. Opening the meeting page counts as joining, and Observers are attendees too.
- **Facilitator controls:** Previous and Next, plus clicking any agenda step, since the API allows any section. End is available from any section, behind a confirm.
- **Rating scale UI:** ten buttons, 1–10, rather than a slider, so a rating is one exact click. The control appears only in Conclude, because the API refuses it elsewhere.
- **Timer format:** `mm:ss`. Over time switches to red "+mm:ss over", next to a word, not colour alone.
- **What if the facilitator closes their tab?** The meeting keeps running and they can come back (state on reconnect). No handoff, per the brief.
