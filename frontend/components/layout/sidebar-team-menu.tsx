"use client";

import { CheckIcon, ChevronsUpDownIcon, UsersRoundIcon } from "lucide-react";
import { useRouter } from "next/navigation";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  useSidebar,
} from "@/components/ui/sidebar";
import { useMe } from "@/hooks/use-auth";
import { initials } from "@/lib/utils/format";

function TeamMark({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-8 shrink-0 place-items-center rounded-lg bg-sidebar-primary font-heading text-[13px] font-semibold text-sidebar-primary-foreground"
    >
      {initials(name)}
    </span>
  );
}

/** The current team, opening the list of the user's teams. */
export function SidebarTeamMenu({ teamId }: { teamId: string }) {
  const router = useRouter();
  const { isMobile } = useSidebar();
  const teams = useMe().data?.teams;
  const current = teams?.find((team) => team.id === teamId);

  if (!teams) return <SidebarMenuSkeleton showIcon />;

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                aria-label="Switch team"
                className="data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground"
              />
            }
          >
            <TeamMark name={current?.name ?? "Team"} />
            <span className="grid min-w-0 flex-1 leading-tight">
              <span className="truncate font-heading text-[15px] font-semibold">{current?.name ?? "Team"}</span>
              <span className="truncate text-xs text-muted-foreground">
                {teams.length} {teams.length === 1 ? "team" : "teams"}
              </span>
            </span>
            <ChevronsUpDownIcon className="ml-auto text-muted-foreground" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent side={isMobile ? "bottom" : "right"} align="start" className="w-60 p-1">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex items-center gap-1.5 px-2 py-1.5 text-xs text-muted-foreground">
                <UsersRoundIcon className="size-3.5" aria-hidden="true" />
                Your teams
              </DropdownMenuLabel>
              {teams.map((team) => (
                <DropdownMenuItem
                  key={team.id}
                  className="gap-2.5 py-2 text-sm"
                  onClick={() => router.push(`/teams/${team.id}`)}
                >
                  <span className="grid size-6 place-items-center rounded-md bg-label text-[11px] font-semibold text-primary">
                    {initials(team.name)}
                  </span>
                  {team.name}
                  {team.id === teamId && <CheckIcon className="ml-auto size-4" aria-label="Current team" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
