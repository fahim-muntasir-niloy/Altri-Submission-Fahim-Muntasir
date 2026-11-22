# Team page

## Goal

`/teams/[teamId]`: one page per team with its Scorecard, Issues, To-Dos and Rocks, as in the approved mockup, inside an app shell (header with team switcher, theme toggle and user menu). `/` sends you to your first team.

Out of scope here: the meeting page and the Start / Join meeting control (next feature), creating To-Dos without an Issue (the API only creates them from an Issue), editing Rocks and Milestones (read-only in the API).

## Approach and decisions

### Routes and shell

- `app/page.tsx` → redirects to `/login` without a session, else to the first team from `/me`.
- `app/teams/[teamId]/layout.tsx` → `AppShell`: guards the session, renders the 72px header (brand, team switcher, theme toggle, user menu with "Switch user" and a red "Sign out").
- `app/teams/[teamId]/page.tsx` → `TeamOverview`. A team you can't open (403/404) shows a plain "You don't have access to this team" message with a link back.
- The page reads `teamId` with `useParams` inside `Suspense` (Cache Components requires dynamic params under a boundary).

### Data

- One hook file per domain (`use-team`, `use-scorecard`, `use-issues`, `use-todos`, `use-rocks`) over one API file per domain.
- Query keys start with `["teams", teamId, …]`. Every mutation invalidates the team's prefix on success. One call keeps statuses, Issue order, overdue flags and the completion rate correct without tracking which write touches which list (each write can affect several: solving an Issue changes both lists, a To-Do from an Issue changes To-Dos and completion).
- No live sync on the Team page: the WebSocket is per meeting (CLAUDE.md), so the page refetches on window focus and after your own writes. The meeting page is where real-time matters.
- All numbers, statuses, overdue/past-due flags and percentages come from the API. The frontend only formats dates (Chicago for timestamps; plain dates as written) and never rounds.

### UI

- **Layout:** content up to 1760px wide (header matches). Insight cards on top (4 across on `xl`, 2 on `sm`). Main column: Scorecard, Rocks, Issues; To-Dos in a 340-400px column on the right. Below `lg` everything stacks, To-Dos last.

- **At a glance (insight cards):** four cards above everything, each a headline number, one line of context and a small chart with hover details:
  - Scorecard: Measurables on track last closed week ("2 of 5", "3 off track") + a line of on-track count per closed week (12 weeks), counted from the statuses the API returns.
  - Rocks: on track or complete of total + a status bar (Complete / On track / Off track) with the Rocks listed on hover.
  - Issues: unsolved count, how many at priority 5, solved count + the priority donut (moved here from the Issues section) with titles on hover.
  - To-Dos: last closed week's completion % and target badge, open/overdue counts + weekly completion bars for the 12 closed weeks with the 90% target as a dashed line. Weeks with nothing due have no bar (a line would invent values).
  - No trend for Rocks or Issues: the data has no history of Rock status, and bucketing Issues into weeks would mean computing company-time weeks in the browser, which CLAUDE.md keeps in the backend.
  - Backend: `GET /teams/{id}/todos/completion/weeks` returns completion for the 13 Scorecard weeks from one read, using the same `completion_for_week` rule as the rules report (tested against `rules_report.json`). The current week is dropped from the chart because it isn't closed.
- **Scorecard:** table, sticky Measurable column, 13 week columns, last closed week shaded, "This week" marked. Each cell shows the value with ✓ / ✕ / ○. Off-track cells get the error tint. Clicking a cell opens a popover: score input (react-hook-form + zod), Save, Clear, the status, and on off-track cells "Make it an Issue" (shows the created or already-open Issue). The table scrolls horizontally on small screens.
- **Issues:** tabs Unsolved / Solved. Add form (title + optional priority). Rows: priority select (5 high … 1 low, or none), title, owner, opened date, source chip (Measurable · week). Actions: "Solve" (inline form, note required) and "+ To-Do" (inline form, title + owner from members who can own, due in 7 days from the API).
- **Issues by priority (donut):** in the Unsolved tab, a shadcn `chart` (Recharts) donut of unsolved Issues by priority, total in the middle, legend with counts beside it (doubles as the table view). Hovering a slice shows the priority, the count and the Issue titles. Priority is ordinal, so the colours are one hue light to dark (the dataviz guide's blue ramp; DESIGN.md's chart-1 is the same blue), flipped in dark mode so priority 5 stays the most prominent; "No priority" is neutral grey. Both ramps pass the dataviz ordinal checks (`validate_palette.js --ordinal`). Colours live as `--priority-*` tokens in `globals.css`.
- **To-Dos:** completion for the last closed week (rate, "done of due", ✓ Meets 90% / ✕ Below 90%, or "Nothing was due"). Open To-Dos with a checkbox, owner, due date, "! Overdue", source Issue chip. Done To-Dos in a collapsed list, newest first.
- **Rocks:** current quarter. Each Rock: title, owner, status pill, progress bar and %, expandable Milestones (✓ / ○, due date, "! Past due").
- **Observers:** no edit controls (inputs hidden or disabled). This is UX only; the server refuses their writes.
- **Libraries, not hand-rolled:** shadcn `Card`, `Table`, `Badge` (status pills), `Progress`, `Tabs`, `Collapsible`, `Popover`, `Select`, `DropdownMenu`, `Checkbox`, `Field` (labels + errors), `Skeleton`; `lucide-react` icons throughout; `sonner` toasts.
- **Errors:** form validation errors show under the field (zod, mirroring the API's limits); API errors from writes show as a toast with the API's message.
- **Density:** the app uses 14px body text in lists and tables, 15px titles, 13px meta, which fits 13 weeks on a 1240px page; shadcn primitives are sized with classes, `components/ui/` isn't edited.

### Dependencies

- `react-hook-form`, `zod`, `@hookform/resolvers`: the forms stack CLAUDE.md asks for.
- `recharts` (through shadcn `chart`): the Issues donut.
- shadcn `dropdown-menu`, `popover`, `input`, `textarea`, `tabs`, `checkbox`, `skeleton`, `collapsible`.

## Todos

- [x] Plan
- [x] API clients + hooks: teams, scorecard, issues, todos, rocks
- [x] Shared bits: status pill, section card, formatting (weeks, dates, goals)
- [x] `/` redirect, app shell + header (team switcher, theme toggle, user menu)
- [x] Scorecard grid + cell popover (edit, clear, Make it an Issue)
- [x] Issues: list, add, priority, solve, + To-Do
- [x] To-Dos: completion, list, done toggle
- [x] Rocks with Milestones
- [x] Observer read-only; no-access message
- [x] Check in a browser: Dana (popover, Make it an Issue on a cell that already has one, Solve validation, Rocks + Milestones), Ellis as Observer (no controls, no access to Sales), light and dark, narrow window with no page scroll, no console errors
- [x] CLAUDE.md folders

## Notes

- `next dev` (with the `@tailwindcss/turbopack` loader in `next.config.ts`) picks up class changes in components but not edits to `globals.css` itself; restart `next dev` after changing tokens.

## Components

- `components/layout/`: `app-shell`, `brand`, `team-switcher`, `user-menu`, `theme-toggle`, `providers`
- `components/team/`: `team-overview` (bento), `team-page-frame`, `team-section-page`, `team-pages`; `components/insights/`: `insight-card`, `scorecard-insight`, `rocks-insight`, `issues-insight`, `todos-insight`, `segment-bar`, `trend-tooltip`, `trend-axis`; `components/shared/`: `section-card`, `status-badge`
- `components/scorecard/`: `scorecard-card`, `score-cell` (popover), `score-form`, `measurable-status`
- `components/issues/`: `issues-card`, `issues-by-priority`, `issue-form`, `issue-row`, `solved-issue-row`, `issue-meta`, `priority-select`, `solve-issue-form`, `issue-todo-form`
- `components/todos/`: `todos-card`, `todo-row`
- `components/rocks/`: `rocks-card`, `rock-row`, `rock-status`, `milestone-list`

## Split into pages

The single Team page became an Overview plus one page per area (see `docs/features/sidebar/plan.md`). The Overview shows only the four summary cards in a bento grid; each card links to its page. `TeamPageFrame` holds the shared header and no-access state; `TeamSectionPage` maps a route to its card.

## Design review pass

- [x] No duplicate stats: the To-Dos card no longer repeats the completion rate shown in the summary card.
- [x] Scorecard cells: no ✓/✕ icons; only off-track cells are tinted, on-track is plain, a missing score is a hollow dash. Legend shows those three.
- [x] Overdue To-Dos and past-due Milestones: red date text with the word ("Overdue Nov 4"), not amber pills.
- [x] Trend charts carry their meaning: dashed goal line labelled "Goal: all N" on the Scorecard trend, "Target 90%" on the To-Do bars, first/last week under both. Donut kept (it lists the Issues on hover).
- [x] ~~Less repetition: `SectionCard` variants (Scorecard `primary`, Rocks `flat`)~~ Dropped once each area got its own page: with one section per page the variants only made pages look inconsistent, so every page uses the same card.
- [x] Summary row and sections share one column grid (`TEAM_COLUMNS`), so the To-Dos summary sits over the To-Dos list.
- [x] Contrast: dark `--muted-foreground` raised to #aeb4be; week labels 11px → 12px.

## Open questions and assumptions

- **First team:** `/` opens the first team `/me` returns (Leadership for most seeded users).
- **Done To-Dos** are all listed (collapsed); the seed has few enough.
- **Priority select** shows "5 · Highest … 1 · Lowest" so the scale's direction is clear.
