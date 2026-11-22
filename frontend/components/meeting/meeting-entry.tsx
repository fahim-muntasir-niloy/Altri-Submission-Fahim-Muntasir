"use client";

import { PlayIcon, PresentationIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { SECTION_INFO } from "@/components/meeting/sections";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCanWrite } from "@/hooks/use-auth";
import { useActiveMeeting, useStartMeeting } from "@/hooks/use-meeting";
import type { Section } from "@/lib/api/meetings";

// Order only: the minutes per section come from the server with the meeting.
const SECTIONS: Section[] = ["scorecard", "ids", "conclude"];

/** /meeting: into the running meeting if there is one, otherwise a start card. */
export function MeetingEntry({ teamId }: { teamId: string }) {
  const router = useRouter();
  const active = useActiveMeeting(teamId);
  const start = useStartMeeting(teamId);
  const canWrite = useCanWrite();
  const runningId = active.data?.id;

  useEffect(() => {
    if (runningId) router.replace(`/teams/${teamId}/meetings/${runningId}`);
  }, [runningId, router, teamId]);

  if (active.error) return <p className="text-error">{active.error.message}</p>;
  if (active.data !== null) return <Skeleton className="h-72 w-full max-w-2xl rounded-xl" />;

  return (
    <Card className="w-full max-w-2xl gap-6 rounded-xl px-6 py-8 shadow-card ring-border sm:px-8">
      <div className="grid gap-2">
        <span className="grid size-11 place-items-center rounded-xl bg-label text-primary">
          <PresentationIcon className="size-6" aria-hidden="true" />
        </span>
        <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.6px]">Level 10 Meeting</h1>
        <p className="text-body">
          {canWrite
            ? "Starting it makes you the facilitator. Teammates join by opening this page."
            : "No meeting is running. When an Admin or Team Member starts one, it opens here."}
        </p>
      </div>
      <ol className="grid gap-2 sm:grid-cols-3" aria-label="Agenda">
        {SECTIONS.map((section) => {
          const { title, icon: Icon, purpose } = SECTION_INFO[section];
          return (
            <li key={section} className="grid gap-1 rounded-lg border border-border p-3">
              <span className="flex items-center gap-2 font-heading font-semibold">
                <Icon className="size-4 text-primary" aria-hidden="true" />
                {title}
              </span>
              <span className="text-[13px] text-body">{purpose}</span>
            </li>
          );
        })}
      </ol>
      {canWrite && (
        <Button
          className="h-11 w-fit rounded-lg px-5 text-[15px]"
          disabled={start.isPending}
          onClick={() =>
            start.mutate(undefined, { onSuccess: (meeting) => router.push(`/teams/${teamId}/meetings/${meeting.id}`) })
          }
        >
          <PlayIcon />
          Start meeting
        </Button>
      )}
    </Card>
  );
}
