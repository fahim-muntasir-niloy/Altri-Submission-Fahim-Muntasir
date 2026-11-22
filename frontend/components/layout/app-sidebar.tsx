"use client";

import { SidebarTeamNav } from "@/components/layout/sidebar-team-nav";
import { SidebarTeamMenu } from "@/components/layout/sidebar-team-menu";
import { SidebarUserMenu } from "@/components/layout/sidebar-user-menu";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarRail } from "@/components/ui/sidebar";

/** Team on top, its pages in the middle, the user at the bottom. Collapses to icons. */
export function AppSidebar({ teamId }: { teamId: string }) {
  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <SidebarTeamMenu teamId={teamId} />
      </SidebarHeader>
      <SidebarContent>
        <SidebarTeamNav teamId={teamId} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarUserMenu />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
