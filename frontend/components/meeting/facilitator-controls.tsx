"use client";

import { ChevronLeftIcon, ChevronRightIcon, SquareIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SECTION_INFO } from "@/components/meeting/sections";
import { useSetSection, useWrapUp } from "@/hooks/use-meeting";
import type { Meeting } from "@/lib/api/meetings";

/**
 * Previous / Next section and End meeting. Shown to the facilitator only; the server checks
 * too. End doesn't close the meeting yet: it moves to Conclude and asks everyone for stars
 * (`WrapUpDialog`), where the facilitator confirms.
 */
export function FacilitatorControls({ teamId, meeting }: { teamId: string; meeting: Meeting }) {
  const setSection = useSetSection(teamId, meeting.id);
  const wrapUp = useWrapUp(teamId, meeting.id);
  const index = meeting.agenda.findIndex((item) => item.section === meeting.section);
  const previous = meeting.agenda[index - 1]?.section;
  const next = meeting.agenda[index + 1]?.section;
  const busy = setSection.isPending || wrapUp.isPending;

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
      <Button
        variant={next ? "outline" : "destructive"}
        className="h-10 rounded-lg px-4 text-sm"
        disabled={busy}
        onClick={() => wrapUp.mutate(true)}
      >
        <SquareIcon />
        End meeting
      </Button>
    </div>
  );
}
