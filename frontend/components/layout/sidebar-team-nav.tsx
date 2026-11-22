"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { TEAM_PAGES, teamPageHref, type TeamPageId } from "@/components/team/team-pages";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useIssues } from "@/hooks/use-issues";
import { useTodos } from "@/hooks/use-todos";

/** Counts shown next to a page: what's waiting there. Reuses the pages' queries. */
function usePageCounts(teamId: string): Partial<Record<TeamPageId, number>> {
  const unsolved = useIssues(teamId, "unsolved").data;
  const todos = useTodos(teamId).data;
  return {
    issues: unsolved?.length,
    todos: todos?.filter((todo) => !todo.done_at).length,
  };
}

/** The team's pages; the current one is highlighted. */
export function SidebarTeamNav({ teamId }: { teamId: string }) {
  const pathname = usePathname();
  const counts = usePageCounts(teamId);
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Team</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu className="gap-0.5">
          {TEAM_PAGES.map(({ id, title, icon: Icon }) => {
            const href = teamPageHref(teamId, id);
            const active = pathname === href;
            return (
              <SidebarMenuItem key={id}>
                <SidebarMenuButton
                  render={<Link href={href} />}
                  isActive={active}
                  tooltip={title}
                  aria-current={active ? "page" : undefined}
                  className="h-9 text-sm"
                  onClick={() => isMobile && setOpenMobile(false)}
                >
                  <Icon aria-hidden="true" />
                  <span>{title}</span>
                </SidebarMenuButton>
                {counts[id] !== undefined && (
                  <SidebarMenuBadge className="top-2 tabular-nums">{counts[id]}</SidebarMenuBadge>
                )}
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
