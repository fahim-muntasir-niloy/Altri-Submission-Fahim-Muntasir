import type { Metadata } from "next";

import { TeamOverview } from "@/components/team/team-overview";

export const metadata: Metadata = { title: "Team · Team Meetings" };

export default function TeamPage() {
  return <TeamOverview />;
}
