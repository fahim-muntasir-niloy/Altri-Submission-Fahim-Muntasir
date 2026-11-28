"use client";

import { ShieldAlertIcon, UserRoundIcon } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { AgendaSteps } from "@/components/meeting/agenda-steps";
import { AttendeeStack } from "@/components/meeting/attendee-stack";
import { ConnectionPill } from "@/components/meeting/connection-pill";
import { FacilitatorControls } from "@/components/meeting/facilitator-controls";
import { MeetingSection } from "@/components/meeting/meeting-section";
import { MeetingSummary } from "@/components/meeting/meeting-summary";
import { SECTION_INFO } from "@/components/meeting/sections";
import { SectionTimer } from "@/components/meeting/section-timer";
import { WrapUpDialog } from "@/components/meeting/wrap-up-dialog";
import { teamPageHref } from "@/components/team/team-pages";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/hooks/use-auth";
import { useJoinMeeting, useMeeting, useSetSection, type ReceivedMeeting } from "@/hooks/use-meeting";
import { useMeetingSocket } from "@/hooks/use-meeting-socket";
import { ApiError } from "@/lib/api/client";

function Unavailable({ teamId, message }: { teamId: string; message: string }) {
  return (
    <div className="mx-auto grid max-w-md justify-items-center gap-3 py-24 text-center">
      <ShieldAlertIcon className="size-10 text-muted-foreground" aria-hidden="true" />
      <h1 className="text-xl font-semibold">{message}</h1>
      <Link
        href={teamPageHref(teamId, "overview")}
        className={buttonVariants({ variant: "outline", className: "h-10 rounded-lg px-4 text-sm" })}
      >
        Back to the team
      </Link>
    </div>
  );
}

/** The running meeting: a sticky band (agenda, timer, people, controls) over the current section. */
function LiveMeeting({ teamId, state }: { teamId: string; state: ReceivedMeeting }) {
  const { meeting } = state;
  const status = useMeetingSocket(teamId, meeting.id);
  const { mutate: join } = useJoinMeeting(teamId);
  const setSection = useSetSection(teamId, meeting.id);
  const me = useMe().data?.user;
  const facilitating = me?.id === meeting.facilitator.id;
  const info = meeting.section ? SECTION_INFO[meeting.section] : undefined;

  // Opening the meeting is joining it (idempotent on the server), Observers included.
  useEffect(() => join(meeting.id), [join, meeting.id]);

  if (status === "denied") return <Unavailable teamId={teamId} message="You don't have access to this meeting" />;

  return (
    <div className="grid gap-6">
      <div className="sticky top-14 z-20 -mx-4 border-b border-border bg-background/95 px-4 pt-4 pb-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-8">
          <div className="grid gap-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className="font-heading text-2xl font-semibold tracking-[-0.4px]">
                {info ? info.title : "Level 10 Meeting"}
              </h1>
              <ConnectionPill status={status} />
              {info && <p className="w-full text-body sm:w-auto">{info.purpose}</p>}
            </div>
            <AgendaSteps
              agenda={meeting.agenda}
              current={meeting.section}
              onSelect={facilitating ? (section) => setSection.mutate(section) : undefined}
              disabled={setSection.isPending}
            />
          </div>
          <SectionTimer state={state} />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <AttendeeStack meeting={meeting} />
          {facilitating ? (
            <FacilitatorControls teamId={teamId} meeting={meeting} />
          ) : (
            <p className="flex items-center gap-1.5 text-sm text-body">
              <UserRoundIcon className="size-4 text-muted-foreground" aria-hidden="true" />
              Facilitated by <span className="font-semibold text-foreground">{meeting.facilitator.name}</span>
            </p>
          )}
        </div>
      </div>
      <MeetingSection teamId={teamId} meeting={meeting} />
      <WrapUpDialog teamId={teamId} meeting={meeting} />
    </div>
  );
}

/** A meeting by id: live while it runs, its summary once it has ended (seeded meetings included). */
export function MeetingRoom({ teamId, meetingId }: { teamId: string; meetingId: string }) {
  const { data, error } = useMeeting(teamId, meetingId);

  let content;
  if (error) {
    const missing = error instanceof ApiError && (error.status === 403 || error.status === 404);
    content = <Unavailable teamId={teamId} message={missing ? "Meeting not found" : error.message} />;
  } else if (!data) {
    content = <Skeleton className="h-64 w-full rounded-xl" />;
  } else if (data.meeting.ended_at) {
    content = <MeetingSummary teamId={teamId} meetingId={meetingId} />;
  } else {
    content = <LiveMeeting teamId={teamId} state={data} />;
  }

  return <div className="mx-auto grid w-full max-w-[1760px] px-4 pt-2 pb-16 sm:px-6 lg:px-8">{content}</div>;
}
