import {
  ChartColumnIcon,
  CircleAlertIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  MountainIcon,
  type LucideIcon,
} from "lucide-react";

export type TeamPageId = "overview" | "scorecard" | "rocks" | "issues" | "todos";

/** A team's pages, in nav order. `segment` is the path under /teams/[teamId]. */
export const TEAM_PAGES: { id: TeamPageId; title: string; icon: LucideIcon; segment: string }[] = [
  { id: "overview", title: "Overview", icon: LayoutDashboardIcon, segment: "" },
  { id: "scorecard", title: "Scorecard", icon: ChartColumnIcon, segment: "/scorecard" },
  { id: "rocks", title: "Rocks", icon: MountainIcon, segment: "/rocks" },
  { id: "issues", title: "Issues", icon: CircleAlertIcon, segment: "/issues" },
  { id: "todos", title: "To-Dos", icon: ListTodoIcon, segment: "/todos" },
];

export function teamPageHref(teamId: string, id: TeamPageId): string {
  const page = TEAM_PAGES.find((candidate) => candidate.id === id);
  return `/teams/${teamId}${page?.segment ?? ""}`;
}
