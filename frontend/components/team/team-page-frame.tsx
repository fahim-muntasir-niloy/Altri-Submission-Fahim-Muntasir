"use client";

import { CalendarDaysIcon, ShieldAlertIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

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
      <Link href="/" className={buttonVariants({ variant: "outline", className: "h-10 rounded-lg px-4 text-sm" })}>
        Go to your team
      </Link>
    </div>
  );
}

/** Every team page: the team name and current weeks on top, or a no-access message. */
export function TeamPageFrame({
  teamId,
  action,
  className,
  children,
}: {
  teamId: string;
  /** Shown beside the team name, e.g. the Overview's meeting button. */
  action?: ReactNode;
  /** Width limit for the content, e.g. a reading width for list pages. */
  className?: string;
  children: ReactNode;
}) {
  const team = useTeam(teamId);
  const scorecard = useScorecard(teamId);
  // Loaded up front so the "+ To-Do" owner list is ready when a form opens.
  useMembers(teamId);

  if (team.error) {
    const denied = team.error instanceof ApiError && (team.error.status === 403 || team.error.status === 404);
    return <NoAccess message={denied ? "You don't have access to this team" : team.error.message} />;
  }

  return (
    <div
      className={cn(
        "mx-auto grid w-full max-w-[1760px] content-start gap-6 px-4 pt-6 pb-16 sm:px-6 lg:px-8",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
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
        {action}
      </div>
      {children}
    </div>
  );
}
