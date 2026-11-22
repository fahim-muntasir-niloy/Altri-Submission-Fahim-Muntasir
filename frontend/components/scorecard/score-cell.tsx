"use client";

import { CircleAlertIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { MEASURABLE_STATUS, MeasurableStatusBadge } from "@/components/scorecard/measurable-status";
import { ScoreForm } from "@/components/scorecard/score-form";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useCanWrite } from "@/hooks/use-auth";
import { useMakeItAnIssue } from "@/hooks/use-scorecard";
import type { Cell, Measurable } from "@/lib/api/scorecard";
import { cn } from "@/lib/utils";
import { formatDay, formatGoal } from "@/lib/utils/format";

const CELL_TONE = {
  on_track: "text-foreground",
  off_track: "bg-error-bg font-semibold text-error",
  pending: "text-muted-foreground",
} as const;

/** A hollow dash: reads as "nothing entered", not as a zero or a value. */
export function NoScore() {
  return (
    <span aria-hidden="true" className="inline-block h-1.5 w-3.5 rounded-full border-[1.5px] border-muted-foreground" />
  );
}

type ScoreCellProps = { teamId: string; measurable: Measurable; cell: Cell };

export function ScoreCell({ teamId, measurable, cell }: ScoreCellProps) {
  const [open, setOpen] = useState(false);
  const canWrite = useCanWrite();
  const makeIssue = useMakeItAnIssue(teamId);
  const { label } = MEASURABLE_STATUS[cell.status];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={`${measurable.name}, week of ${formatDay(cell.week_start)}: ${cell.value ?? "no score"}, ${label}`}
        className={cn(
          "flex h-10 w-full min-w-14 items-center justify-end gap-1 rounded-md px-1.5 text-sm tabular-nums outline-none hover:ring-1 hover:ring-border focus-visible:ring-2 focus-visible:ring-ring/40",
          CELL_TONE[cell.status],
        )}
      >
        {cell.value === null ? <NoScore /> : cell.value}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 gap-3 rounded-xl p-4 text-sm shadow-card">
        <div className="grid gap-1">
          <p className="font-semibold">{measurable.name}</p>
          <p className="text-[13px] text-muted-foreground">
            Week of {formatDay(cell.week_start)} · Goal {formatGoal(measurable.goal)}
          </p>
        </div>
        <MeasurableStatusBadge status={cell.status} />
        {canWrite ? (
          <ScoreForm teamId={teamId} measurable={measurable} cell={cell} onDone={() => setOpen(false)} />
        ) : (
          <p className="text-[13px] text-muted-foreground">
            Score: {cell.value ?? "none yet"}. Observers can&apos;t edit scores.
          </p>
        )}
        {canWrite && cell.status === "off_track" && (
          <Button
            type="button"
            variant="outline"
            disabled={makeIssue.isPending}
            className="h-10 rounded-lg text-sm"
            onClick={() =>
              makeIssue.mutate(
                { measurableId: measurable.id, week: cell.week_start },
                {
                  onSuccess: (issue) => {
                    toast.success(`On the Issues list: ${issue.title}`);
                    setOpen(false);
                  },
                },
              )
            }
          >
            <CircleAlertIcon className="size-4" />
            Make it an Issue
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}
