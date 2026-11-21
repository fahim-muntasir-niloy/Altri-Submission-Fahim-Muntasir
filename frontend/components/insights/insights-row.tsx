import { IssuesInsight } from "@/components/insights/issues-insight";
import { RocksInsight } from "@/components/insights/rocks-insight";
import { ScorecardInsight } from "@/components/insights/scorecard-insight";
import { TodosInsight } from "@/components/insights/todos-insight";

/** The team at a glance: one card per area, each with a trend or breakdown. */
export function InsightsRow({ teamId }: { teamId: string }) {
  return (
    <section aria-label="At a glance" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <ScorecardInsight teamId={teamId} />
      <RocksInsight teamId={teamId} />
      <IssuesInsight teamId={teamId} />
      <TodosInsight teamId={teamId} />
    </section>
  );
}
