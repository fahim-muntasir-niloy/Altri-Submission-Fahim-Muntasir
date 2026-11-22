# Sidebar

## Goal

Replace the top header with an app sidebar so moving around is one click: jump to any section of the Team page, switch teams, and reach your account, with a fresher frame around the content.

Out of scope: new pages or links to features that don't exist yet (the Meeting page gets its nav item when it's built), resizable widths, remembering the collapsed state across reloads.

## Approach

- shadcn `sidebar` (adds `sheet` and `hooks/use-mobile.ts`). Composed from its parts, nothing hand-rolled: `SidebarProvider`, `Sidebar` (`variant="inset"`, `collapsible="icon"`), `SidebarHeader`, `SidebarContent`, `SidebarGroup`, `SidebarMenu*`, `SidebarFooter`, `SidebarRail`, `SidebarInset`, `SidebarTrigger`.
- **Header:** team menu (`DropdownMenu` on a large `SidebarMenuButton`): team initials, team name, "N teams", and the list of teams. Replaces the header's team `Select`.
- **Content:** a "Team" group linking to the team's pages: Overview, Scorecard, Rocks, Issues, To-Dos (`components/team/team-pages.ts`, shared with the Overview cards). The current page is active (`usePathname`). Issues and To-Dos carry a `SidebarMenuBadge` with the unsolved / open count from the existing queries, so no extra requests.
- **Footer:** the user as a large menu button (avatar, name, role) opening Switch user / Sign out. Replaces the header's user menu.
- **Inset top bar:** sticky, 56px, with the sidebar trigger, the product name (links home) and the theme toggle. The team name is already in the sidebar and the page title.
- Collapsed to icons on desktop (Ctrl/⌘+B, the rail, or the trigger); tooltips name each icon. On phones it opens as a sheet from the trigger.
- Dark mode: the inset panel is the page background, so the sidebar frame gets a slightly darker token than the page to keep the panel reading as raised.

### Tradeoffs

- ~~Anchor links to sections of one page~~ → one page per area (changed at the user's request): `/teams/[id]` is an Overview of the four summary cards in a bento grid, each card and sidebar item opening `/scorecard`, `/rocks`, `/issues` or `/todos`. Each page gets the whole width for one job; the cost is a navigation to reach a list, which the cards and sidebar make one click.
- The collapsed state isn't persisted: the shadcn provider writes a cookie but reading it needs a server-rendered layout, and the shell renders client-only (token in localStorage). Default is expanded.

## Todos

- [x] Plan
- [x] Add shadcn sidebar
- [x] `AppSidebar`: team menu, section nav with badges and active state, user menu, rail
- [x] `AppShell` on `SidebarProvider` + `SidebarInset` with the top bar; remove `team-switcher` and `user-menu`
- [x] ~~Section ids + scroll margin~~ replaced by routes: Overview bento + one page per area
- [x] Check: light/dark, collapsed (Ctrl+B), page links + active state, Overview cards open their page, team and account menus, no console errors
- [ ] Check phone width (sheet): the automated browser window couldn't be resized
- [x] CLAUDE.md folders (`hooks/` holds small UI hooks too)

## Notes

- `hooks/use-mobile.ts` (generated) rewritten on `useSyncExternalStore`: the generated version sets state inside an effect, which the React lint rule rejects.

## Open questions and assumptions

- **What goes in the nav?** Only things that exist: the team's pages and the user's teams.
- **Overview layout:** Scorecard spans two columns (the weekly pulse, so the trend gets room), Issues runs two rows tall (donut above its legend), Rocks and To-Dos fill the row below. One column on phones, two on tablets.
