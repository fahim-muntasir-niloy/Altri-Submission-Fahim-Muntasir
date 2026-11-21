import { CalendarIcon, ChartColumnIcon, UserRoundIcon } from "lucide-react";

import type { Issue } from "@/lib/api/issues";
import { formatDay, formatTimestampDay } from "@/lib/utils/format";

/** Owner, a date, and the Scorecard cell the Issue came from. */
export function IssueMeta({ issue, dateLabel, date }: { issue: Issue; dateLabel: string; date: string }) {
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
      <span className="flex items-center gap-1">
        <UserRoundIcon className="size-3.5" aria-hidden="true" />
        {issue.owner.name}
      </span>
      <span className="flex items-center gap-1 tabular-nums">
        <CalendarIcon className="size-3.5" aria-hidden="true" />
        {dateLabel} {formatTimestampDay(date)}
      </span>
      {issue.source && (
        <span className="flex items-center gap-1 rounded-md bg-label px-2 py-0.5 font-medium text-primary">
          <ChartColumnIcon className="size-3.5" aria-hidden="true" />
          {issue.source.measurable_name} · {formatDay(issue.source.week_start)}
        </span>
      )}
    </div>
  );
}
