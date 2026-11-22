import type { Metadata } from "next";

import { TeamSectionPage } from "@/components/team/team-section-page";

export const metadata: Metadata = { title: "Issues · Team Meetings" };

// Renders after the browser has read the sign-in token (see AppShell), so not instant.
export const instant = false;

export default function Page() {
  return <TeamSectionPage section="issues" />;
}
