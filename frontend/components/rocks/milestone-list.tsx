import { CalendarIcon, CircleCheckIcon, CircleIcon } from "lucide-react";

import type { Milestone } from "@/lib/api/rocks";
import { cn } from "@/lib/utils";
import { formatDay } from "@/lib/utils/format";

export function MilestoneList({ milestones }: { milestones: Milestone[] }) {
  if (milestones.length === 0) {
    return <p className="pb-4 text-[13px] text-muted-foreground">No Milestones: the status is the one recorded.</p>;
  }
  return (
    <ul className="mb-4 grid gap-2 border-l-2 border-border-soft pl-4">
      {milestones.map((milestone) => (
        <li key={milestone.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
          {milestone.done ? (
            <CircleCheckIcon className="size-4 text-ok" aria-label="Done" />
          ) : (
            <CircleIcon className="size-4 text-muted-foreground" aria-label="Not done" />
          )}
          <span className={milestone.done ? "text-muted-foreground" : undefined}>{milestone.title}</span>
          <span
            className={cn(
              "flex items-center gap-1 justify-self-end text-[13px] whitespace-nowrap text-muted-foreground tabular-nums",
              milestone.past_due && "font-semibold text-error",
            )}
          >
            <CalendarIcon className="size-3.5" aria-hidden="true" />
            {milestone.past_due && "Past due "}
            {formatDay(milestone.due_date)}
          </span>
        </li>
      ))}
    </ul>
  );
}
