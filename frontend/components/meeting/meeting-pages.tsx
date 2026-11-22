"use client";

import { useParams } from "next/navigation";

import { MeetingEntry } from "@/components/meeting/meeting-entry";
import { MeetingRoom } from "@/components/meeting/meeting-room";
import { TeamPageFrame } from "@/components/team/team-page-frame";

/** Route adapters: read the ids from the URL so the page files stay server components. */
export function MeetingEntryPage() {
  const { teamId } = useParams<{ teamId: string }>();
  return (
    <TeamPageFrame teamId={teamId}>
      <MeetingEntry teamId={teamId} />
    </TeamPageFrame>
  );
}

export function MeetingRoomPage() {
  const { teamId, meetingId } = useParams<{ teamId: string; meetingId: string }>();
  // Keyed so a different meeting starts with fresh socket state.
  return <MeetingRoom key={meetingId} teamId={teamId} meetingId={meetingId} />;
}
