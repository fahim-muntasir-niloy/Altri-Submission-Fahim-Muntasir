# Dark mode

## Goal

A dark theme next to the DESIGN.md light theme, chosen from a Light / Dark / System menu, remembered per browser, with no flash of the wrong theme on load.

Out of scope: per-user theme stored on the server.

## Approach and decisions

- **Library:** `next-themes` (what shadcn documents for dark mode). It injects the inline script that sets the theme before first paint (the technique in the Next 16 `preventing-flash-before-hydration` guide), handles System and cross-tab sync. Chosen over a hand-written script so we don't maintain our own.
- **Mechanism:** `ThemeProvider attribute="class"` puts `dark` on `<html>` (the variant shadcn components already use) and sets `color-scheme`. `<html>` has `suppressHydrationWarning` because the class is set before React hydrates.
- **Choice:** `light`, `dark` or `system` (default) in `localStorage` (`altri.theme`). `system` follows `prefers-color-scheme` and keeps following it while the page is open.
- **Palette:** DESIGN.md has no dark palette, so one is derived from it, keeping its rules:
  - Surfaces are near-black with a slight navy tint (`#0b0d12` page, `#12151c` cards); hairlines `#262b35`.
  - Navy text on dark fails contrast, so `primary` becomes a light periwinkle (`#a9baf0`) with navy text on primary buttons.
  - Status colours keep their meaning: lighter text on a dark tint of the same hue (✓ green, ! amber, ✕ red, neutral grey); every text pair stays at or above 4.5:1.
  - Red, amber and green are still only for statuses (and the destructive sign-out).
- **Toggle:** a lucide sun/moon icon button with a dropdown (Light / Dark / System), in the app header and on the sign-in page.
- **Icons:** shadcn's `iconLibrary` switched from Hugeicons to `lucide-react`, and the generated components were regenerated with it.

## Todos

- [x] Dark tokens in `globals.css`
- [x] `next-themes` provider in `components/layout/providers.tsx` (with Sonner and Tooltip providers)
- [x] `components/layout/theme-toggle.tsx`; on the sign-in page (header gets it with the Team page)
- [x] Check: dark applies before paint on a production build, System follows the OS (OS was dark), contrast computed (all text pairs >= 7:1)

## Notes

- `next dev` kept serving a cached stylesheet without the `.dark` block after the edit; a production build had it. Restart `next dev` if dark mode looks unstyled.

## Open questions and assumptions

- **Default is System**, so people with a dark OS get dark on first visit.
