"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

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
import { useActiveMeeting } from "@/hooks/use-meeting";
import { useTodos } from "@/hooks/use-todos";

/** Badges next to a page: what's waiting there, and a running meeting. Reuses the pages' queries. */
function usePageBadges(teamId: string): Partial<Record<TeamPageId, ReactNode>> {
  const unsolved = useIssues(teamId, "unsolved").data;
  const todos = useTodos(teamId).data;
  const meeting = useActiveMeeting(teamId).data;
  return {
    meeting: meeting && (
      <span className="flex items-center gap-1 text-ok">
        <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-ok" />
        Live
      </span>
    ),
    issues: unsolved?.length,
    todos: todos?.filter((todo) => !todo.done_at).length,
  };
}

/** The meeting item stays current on the meeting itself (/meetings/[id]) as well as the entry. */
function isCurrent(pathname: string, teamId: string, id: TeamPageId, href: string): boolean {
  if (id === "meeting") return pathname === href || pathname.startsWith(`/teams/${teamId}/meetings/`);
  return pathname === href;
}

/** The team's pages; the current one is highlighted. */
export function SidebarTeamNav({ teamId }: { teamId: string }) {
  const pathname = usePathname();
  const badges = usePageBadges(teamId);
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Team</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu className="gap-0.5">
          {TEAM_PAGES.map(({ id, title, icon: Icon }) => {
            const href = teamPageHref(teamId, id);
            const active = isCurrent(pathname, teamId, id, href);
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
                {badges[id] !== undefined && badges[id] !== null && (
                  <SidebarMenuBadge className="top-2 tabular-nums">{badges[id]}</SidebarMenuBadge>
                )}
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
