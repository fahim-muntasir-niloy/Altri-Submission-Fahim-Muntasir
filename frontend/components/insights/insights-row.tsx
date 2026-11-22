import { IssuesInsight } from "@/components/insights/issues-insight";
import { RocksInsight } from "@/components/insights/rocks-insight";
import { ScorecardInsight } from "@/components/insights/scorecard-insight";
import { TodosInsight } from "@/components/insights/todos-insight";
import { TEAM_COLUMNS } from "@/components/team/team-columns";
import { cn } from "@/lib/utils";

/**
 * The team at a glance: one card per area, each with a trend or breakdown. Uses the
 * same two columns as the sections below (TEAM_COLUMNS), so the To-Dos summary sits
 * directly above the To-Dos list and the edges line up.
 */
export function InsightsRow({ teamId }: { teamId: string }) {
  return (
    <section aria-label="At a glance" className={cn("grid gap-6", TEAM_COLUMNS)}>
      <div className="grid min-w-0 gap-6 sm:grid-cols-3">
        <ScorecardInsight teamId={teamId} />
        <RocksInsight teamId={teamId} />
        <IssuesInsight teamId={teamId} />
      </div>
      <TodosInsight teamId={teamId} />
    </section>
  );
}
