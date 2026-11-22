import {
  ChartColumnIcon,
  CircleAlertIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  MountainIcon,
  type LucideIcon,
} from "lucide-react";

export type TeamSectionId = "overview" | "scorecard" | "rocks" | "issues" | "todos";

/** The Team page's sections, in page order. Their ids are the anchors the sidebar links to. */
export const TEAM_SECTIONS: { id: TeamSectionId; title: string; icon: LucideIcon }[] = [
  { id: "overview", title: "Overview", icon: LayoutDashboardIcon },
  { id: "scorecard", title: "Scorecard", icon: ChartColumnIcon },
  { id: "rocks", title: "Rocks", icon: MountainIcon },
  { id: "issues", title: "Issues", icon: CircleAlertIcon },
  { id: "todos", title: "To-Dos", icon: ListTodoIcon },
];
