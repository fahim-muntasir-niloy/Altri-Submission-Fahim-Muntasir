"use client";

import { ChevronLeftIcon, ChevronRightIcon, SquareIcon } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { SECTION_INFO } from "@/components/meeting/sections";
import { useEndMeeting, useSetSection } from "@/hooks/use-meeting";
import type { Meeting } from "@/lib/api/meetings";

/** Previous / Next section and End meeting. Shown to the facilitator only; the server checks too. */
export function FacilitatorControls({ teamId, meeting }: { teamId: string; meeting: Meeting }) {
  const setSection = useSetSection(teamId, meeting.id);
  const end = useEndMeeting(teamId, meeting.id);
  const index = meeting.agenda.findIndex((item) => item.section === meeting.section);
  const previous = meeting.agenda[index - 1]?.section;
  const next = meeting.agenda[index + 1]?.section;
  const busy = setSection.isPending || end.isPending;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        className="h-10 rounded-lg px-3 text-sm"
        disabled={!previous || busy}
        onClick={() => previous && setSection.mutate(previous)}
      >
        <ChevronLeftIcon />
        {previous ? SECTION_INFO[previous].title : "Previous"}
      </Button>
      {next && (
        <Button className="h-10 rounded-lg px-4 text-sm" disabled={busy} onClick={() => setSection.mutate(next)}>
          Next: {SECTION_INFO[next].title}
          <ChevronRightIcon />
        </Button>
      )}
      <AlertDialog>
        <AlertDialogTrigger
          render={<Button variant={next ? "outline" : "destructive"} className="h-10 rounded-lg px-4 text-sm" />}
          disabled={busy}
        >
          <SquareIcon />
          End meeting
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>End the meeting for everyone?</AlertDialogTitle>
            <AlertDialogDescription>
              Everyone moves to the summary, and ratings close. The meeting can&apos;t be restarted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep going</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => end.mutate()}>
              End meeting
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
