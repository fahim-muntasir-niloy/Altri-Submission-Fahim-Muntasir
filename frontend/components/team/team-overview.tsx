"use client";

import { CalendarDaysIcon, ShieldAlertIcon } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { InsightsRow } from "@/components/insights/insights-row";
import { IssuesCard } from "@/components/issues/issues-card";
import { RocksCard } from "@/components/rocks/rocks-card";
import { ScorecardCard } from "@/components/scorecard/scorecard-card";
import { TodosCard } from "@/components/todos/todos-card";
import { TEAM_COLUMNS } from "@/components/team/team-columns";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useScorecard } from "@/hooks/use-scorecard";
import { useMembers, useTeam } from "@/hooks/use-team";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { formatWeekRange } from "@/lib/utils/format";

function NoAccess({ message }: { message: string }) {
  return (
    <div className="mx-auto grid max-w-md justify-items-center gap-3 py-24 text-center">
      <ShieldAlertIcon className="size-10 text-muted-foreground" aria-hidden="true" />
      <h1 className="text-xl font-semibold">{message}</h1>
      <Link
        href="/"
        className={buttonVariants({
          variant: "outline",
          className: "h-10 rounded-lg px-4 text-sm",
        })}
      >
        Go to your team
      </Link>
    </div>
  );
}

/** The Team page: Scorecard, Issues and To-Dos, Rocks. */
export function TeamOverview() {
  const { teamId } = useParams<{ teamId: string }>();
  const team = useTeam(teamId);
  const scorecard = useScorecard(teamId);
  // Loaded up front so the "+ To-Do" owner list is ready when a form opens.
  useMembers(teamId);

  if (team.error) {
    const denied = team.error instanceof ApiError && (team.error.status === 403 || team.error.status === 404);
    return <NoAccess message={denied ? "You don't have access to this team" : team.error.message} />;
  }

  return (
    <div className="mx-auto grid w-full max-w-[1760px] gap-6 px-4 pt-6 pb-16 sm:px-6 lg:px-8">
      <div id="overview" className="scroll-mt-20">
        {team.data ? (
          <h1 className="text-[34px] leading-tight font-semibold tracking-[-0.8px]">{team.data.name}</h1>
        ) : (
          <Skeleton className="h-10 w-56" />
        )}
        {scorecard.data && (
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-body tabular-nums">
            <CalendarDaysIcon className="size-4" aria-hidden="true" />
            This week: {formatWeekRange(scorecard.data.current_week)}
            <span className="text-muted-foreground">·</span>
            Last closed week: {formatWeekRange(scorecard.data.last_closed_week)}
          </p>
        )}
      </div>
      <InsightsRow teamId={teamId} />
      {/* Main column: Scorecard, Rocks, Issues. To-Dos run down the right side on wide
          screens and come last when the columns stack. */}
      <div className={cn("grid items-start gap-6", TEAM_COLUMNS)}>
        <div className="grid min-w-0 gap-6 lg:col-start-1">
          <ScorecardCard teamId={teamId} />
          <RocksCard teamId={teamId} />
          <IssuesCard teamId={teamId} />
        </div>
        <div className="min-w-0 lg:col-start-2 lg:row-start-1">
          <TodosCard teamId={teamId} />
        </div>
      </div>
    </div>
  );
}
