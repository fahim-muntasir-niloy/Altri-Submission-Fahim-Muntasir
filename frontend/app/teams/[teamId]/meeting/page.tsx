import type { Metadata } from "next";

import { MeetingEntryPage } from "@/components/meeting/meeting-pages";

export const metadata: Metadata = { title: "Meeting · Team Meetings" };

// Renders after the browser has read the sign-in token (see AppShell), so not instant.
export const instant = false;

export default function Page() {
  return <MeetingEntryPage />;
}
