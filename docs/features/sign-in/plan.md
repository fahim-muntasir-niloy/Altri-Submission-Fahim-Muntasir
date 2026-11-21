# Sign-in (and frontend foundation)

## Goal

A sign-in page where you pick one of the seeded users and continue as them (brief: demo sign-in, no passwords). It is the first frontend screen, so it also lays the foundation every later screen uses: the DESIGN.md theme on top of shadcn, the typed API client, the TanStack Query provider and the stored session.

Out of scope: passwords, sign-up, refresh tokens, the Team page (next feature). After sign-in, `/` shows a temporary "signed in as" screen with the user's teams until the Team page replaces it.

## Approach and decisions

- **Picker:** shadcn `Select` (Base UI, base-mira style). Each menu item shows an initials avatar, the name and the role ("Admin", "Team Member", "Observer"). The trigger shows the same row for the chosen user. One navy "Continue" button. Users come from `GET /users`, in seed order.
- **Theme:** DESIGN.md colours mapped onto the shadcn CSS variables in `app/globals.css` (navy primary, hairline borders, ink/body/mute text), plus status tokens (`ok`, `warning`, `error`, `neutral` with `-bg`) for later screens. `--radius` 12px so buttons land near 10px, inputs at 12px and cards at 16px (`rounded-xl`). Font: Instrument Sans via `next/font`. Light only: DESIGN.md defines no dark palette, so the shadcn `.dark` block is removed.
- **Density:** base-mira is compact (`text-xs`, 28px controls). The sign-in page sizes its controls up to DESIGN.md (56px picker that fits the avatar, 48px button, 15px labels) with classes on the page's components, leaving `components/ui/` untouched.
- **Session:** `POST /auth/login` returns a bearer token, stored in `localStorage`. `lib/api/session.ts` holds it (with listeners for `useSyncExternalStore`); `lib/api/client.ts` adds it to every request and parses the `{error: {code, message}}` shape into an `ApiError`. A 401 clears the token, and the screen sends you back to `/login`. Storing the token in `localStorage` is acceptable for a demo sign-in without passwords (an httpOnly cookie would need a same-site backend route; noted in the README's sign-in assumption).
- **Data layer:** `hooks/use-auth.ts` (`useUsers`, `useMe`, `useSignIn`, `useSignOut`) over `lib/api/auth.ts`. Signing in clears the query cache so nothing from the previous user leaks into the next.
- **Rendering:** the pages are server components that render client components; anything reading the token runs on the client only (`useSyncExternalStore` with a `null` server snapshot, so hydration never mismatches).

### Dependencies

- `@tanstack/react-query`: the one server-state layer CLAUDE.md asks for.
- shadcn `select`, `avatar`, `label` (generated into `components/ui/`).

## Todos

- [x] Plan
- [x] Theme: DESIGN.md tokens in `globals.css`, Instrument Sans in `layout.tsx`
- [x] `lib/utils/` (cn + format helpers), `lib/api/client.ts`, `lib/api/auth.ts`
- [x] Query provider, `hooks/use-auth.ts`
- [x] `/login` page with the user picker
- [x] `/` temporary signed-in screen (redirects to `/login` without a session)
- [x] Lint, typecheck, build; check the page in a browser against the running API (picker, sign-in, `/` redirect without a session, sign-out, preselected current user, 400px width, no console errors)
- [x] CLAUDE.md layout updated for new folders

## Open questions and assumptions

- **Role label:** the user record's role is shown as their "position"; there is no job title in the seed.
- **Already signed in on `/login`:** the page still shows the picker (so you can switch user) and preselects the current user.
