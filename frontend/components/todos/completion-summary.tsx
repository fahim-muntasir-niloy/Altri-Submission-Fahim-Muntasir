"use client";

import { CheckIcon, MinusIcon, XIcon } from "lucide-react";

import { StatusBadge } from "@/components/shared/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useCompletion } from "@/hooks/use-todos";
import { formatWeekRange } from "@/lib/utils/format";

/** Last closed week's completion rate, exactly as the API computes it. */
export function CompletionSummary({ teamId }: { teamId: string }) {
  const { data } = useCompletion(teamId);
  if (!data) return <Skeleton className="h-[76px] w-full rounded-lg" />;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-muted p-4">
      <span className="font-mono text-[26px] leading-none font-semibold tabular-nums">
        {data.rate_percent === null ? "–" : `${data.rate_percent}%`}
      </span>
      <span className="text-[13px] leading-snug text-body tabular-nums">
        {data.due === 0 ? "Nothing was due" : `${data.done} of ${data.due} done on time`}
        <br />
        Last closed week, {formatWeekRange(data.week_start)}
      </span>
      {data.meets_target === true && (
        <StatusBadge tone="ok" icon={CheckIcon}>
          Meets 90% target
        </StatusBadge>
      )}
      {data.meets_target === false && (
        <StatusBadge tone="error" icon={XIcon}>
          Below 90% target
        </StatusBadge>
      )}
      {data.meets_target === null && (
        <StatusBadge tone="neutral" icon={MinusIcon}>
          No target this week
        </StatusBadge>
      )}
    </div>
  );
}
