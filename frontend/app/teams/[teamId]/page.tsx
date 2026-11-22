import type { Metadata } from "next";

import { TeamOverview } from "@/components/team/team-overview";

export const metadata: Metadata = { title: "Overview · Team Meetings" };

// The page renders only after the browser has read the sign-in token (see AppShell) and
// loads its data from the API in the browser, so a navigation here can't be instant.
export const instant = false;

export default function TeamPage() {
  return <TeamOverview />;
}
