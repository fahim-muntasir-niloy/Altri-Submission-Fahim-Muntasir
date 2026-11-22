"use client";

import { useParams } from "next/navigation";

import { IssuesInsight } from "@/components/insights/issues-insight";
import { RocksInsight } from "@/components/insights/rocks-insight";
import { ScorecardInsight } from "@/components/insights/scorecard-insight";
import { TodosInsight } from "@/components/insights/todos-insight";
import { MeetingButton } from "@/components/meeting/meeting-button";
import { TeamPageFrame } from "@/components/team/team-page-frame";

/**
 * The Overview: one summary card per area in a bento grid, each opening its page.
 * Scorecard is the widest (the weekly pulse); Issues runs two rows tall for its breakdown.
 */
export function TeamOverview() {
  const { teamId } = useParams<{ teamId: string }>();

  return (
    <TeamPageFrame teamId={teamId} className="max-w-[1400px]" action={<MeetingButton teamId={teamId} />}>
      <section aria-label="Team overview" className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <ScorecardInsight teamId={teamId} className="md:col-span-2" />
        <IssuesInsight teamId={teamId} className="md:col-span-2 xl:col-span-1 xl:row-span-2" />
        <RocksInsight teamId={teamId} />
        <TodosInsight teamId={teamId} />
      </section>
    </TeamPageFrame>
  );
}
