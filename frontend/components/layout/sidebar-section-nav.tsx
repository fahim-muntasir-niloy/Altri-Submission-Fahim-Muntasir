"use client";

import { TEAM_SECTIONS, type TeamSectionId } from "@/components/team/team-sections";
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
import { useActiveSection } from "@/hooks/use-active-section";
import { useIssues } from "@/hooks/use-issues";
import { useTodos } from "@/hooks/use-todos";

const IDS = TEAM_SECTIONS.map((section) => section.id);

/** Counts shown next to a section: what's waiting there. Reuses the page's queries. */
function useSectionCounts(teamId: string): Partial<Record<TeamSectionId, number>> {
  const unsolved = useIssues(teamId, "unsolved").data;
  const todos = useTodos(teamId).data;
  return {
    issues: unsolved?.length,
    todos: todos?.filter((todo) => !todo.done_at).length,
  };
}

/** Jump links to the Team page's sections; the one in view is highlighted. */
export function SidebarSectionNav({ teamId }: { teamId: string }) {
  const active = useActiveSection(IDS);
  const counts = useSectionCounts(teamId);
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <SidebarGroup>
      <SidebarGroupLabel>On this page</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu className="gap-0.5">
          {TEAM_SECTIONS.map(({ id, title, icon: Icon }) => (
            <SidebarMenuItem key={id}>
              <SidebarMenuButton
                render={<a href={`#${id}`} />}
                isActive={active === id}
                tooltip={title}
                aria-current={active === id ? "location" : undefined}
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
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
