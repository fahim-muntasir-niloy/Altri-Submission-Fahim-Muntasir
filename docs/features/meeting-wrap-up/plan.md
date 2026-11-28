# Meeting wrap-up: star rating popup on End

## Goal

When the facilitator clicks **End meeting**, every attending Admin or Team Member gets a popup asking them to rate the meeting with 10 stars (1–10). The facilitator sees who has rated and then ends the meeting, or goes back to it.

Out of scope: rating after the meeting has ended (the brief closes ratings at the end, and the summary is recorded then), a timeout that ends the meeting on its own (only the facilitator ends it), and reminders to people who skip.

## Approach

### Server: a "wrapping up" step before End

The popup has to show in every browser at once, so the server holds it as meeting state, pushed over the socket like a section change.

- **Column:** `meeting.wrapping_up_at timestamptz NULL`, set from the meeting clock. CHECK: `wrapping_up_at IS NULL OR wrapping_up_at >= started_at`.
- **Routes (facilitator only, `TeamWrite`):**
  - `POST /teams/{t}/meetings/{id}/wrap-up` starts the wrap-up. Calling it again keeps the first time.
  - `DELETE /teams/{t}/meetings/{id}/wrap-up` goes back to the meeting.
  - Both use a conditional `UPDATE … WHERE facilitator_id = :me AND ended_at IS NULL`, like the section change, and return 409 on an ended meeting and 403 for anyone else.
- **Starting a wrap-up moves the meeting to Conclude** (keeping Conclude's timer if it's already there). The brief puts rating in Conclude, so the rating rule stays exactly as it was: Conclude only, attendees only, no Observers, changeable until the end.
- **Leaving Conclude cancels the wrap-up** (a section change clears `wrapping_up_at`), so ratings and the popup are never open outside Conclude.
- **End:** unchanged. It works from any state, wrapping up or not, so the API stays usable without the popup.
- `MeetingOut` gains `wrapping_up_at`. Each change calls `publish` before commit, so every open meeting page gets the new state.

**Tradeoffs:**
- A sub-resource (`/wrap-up`, POST/DELETE) rather than a field on PATCH: it matches `/end`, and it keeps PATCH to "move to a section".
- A timestamp rather than a boolean: it costs nothing, and the popup can tell one wrap-up from the next, so "Skip" in one doesn't hide the popup in a later one.

### Frontend

- **`StarRating`** (`components/meeting/star-rating.tsx`): 10 lucide stars in a radio group. Hover or focus previews a value, click sets it, arrow keys move. Readable label ("8 of 10"). Large hit targets. It also replaces the 1–10 toggle group in Conclude's rating panel, so rating looks the same everywhere.
- **`WrapUpDialog`** (`components/meeting/wrap-up-dialog.tsx`), a shadcn `dialog`:
  - **Attendees who can rate:** opens when `wrapping_up_at` is set. Shows the stars (pre-filled if already rated) and "Done". It closes for them on Done, Esc or outside click, until the next wrap-up.
  - **Facilitator:** the same stars, plus who has rated so far, then **End meeting** or **Keep going**. Keep going (or Esc) cancels the wrap-up for everyone.
  - **Observers:** no popup; they can't rate.
- The **End meeting** button starts the wrap-up instead of opening the old confirm dialog. The wrap-up dialog is now the confirm step.
- `RatingList` (who has rated) is pulled out of `RatingPanel` and used in both places.

### Dependencies

- shadcn `dialog`: a generated component, like `alert-dialog`. `AlertDialog` is meant for a forced choice, while attendees should be able to close this popup.

## Todos

- [x] Plan
- [x] Migration + model `wrapping_up_at`
- [x] Service + routes: start/cancel wrap-up (moves to Conclude); section change clears it; `MeetingOut.wrapping_up_at`
- [x] API tests: facilitator only, Observer refused, ended → 409, wrap-up moves to Conclude (keeps its timer if already there), leaving Conclude cancels it, idempotent start
- [x] Frontend: API client + hooks, `StarRating`, `RatingList`, `WrapUpDialog`, End button starts the wrap-up
- [x] Check in two browsers: facilitator ends → member gets the popup → rates → facilitator sees it → ends; Keep going closes the popup everywhere; Observer sees none
- [x] decisions.md §3, README assumptions, CLAUDE.md if commands change (none did)

## Notes

- **Checked by hand** (browser pane as one user, API as the other; see the meeting-page plan for why): popup appears live in Scorecard (meeting moves to Conclude); rating saves; Keep going closes it for the attendee; a refresh during the wrap-up reopens it; facilitator view lists ratings; End shows the summary with the average (8.5); an Observer's page follows to Conclude with no popup.
- **Fixed during the check:** focusing a star previewed it, and the dialog focuses the first star on open, so an unrated user looked rated 1. The preview is now hover-only.

## Open questions and assumptions

- **Who gets the popup:** every attending Admin or Team Member, including those who already rated (pre-filled), so everyone gets one last chance to change it. Observers don't.
- **Ending from Scorecard or IDS** moves the meeting to Conclude first, to keep brief 2.5's "in Conclude, each attending Admin or Team Member rates" exact. The alternative, ratings opening in any section while wrapping up, would have stretched the brief.
- **Keep going** stays in Conclude; the facilitator moves on with Previous as usual.
