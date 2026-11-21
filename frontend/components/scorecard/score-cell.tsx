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
  on_track: "text-foreground [&>svg]:text-ok",
  off_track: "bg-error-bg font-semibold text-error",
  pending: "text-muted-foreground",
} as const;

type ScoreCellProps = { teamId: string; measurable: Measurable; cell: Cell };

export function ScoreCell({ teamId, measurable, cell }: ScoreCellProps) {
  const [open, setOpen] = useState(false);
  const canWrite = useCanWrite();
  const makeIssue = useMakeItAnIssue(teamId);
  const { icon: Icon, label } = MEASURABLE_STATUS[cell.status];
  const value = cell.value === null ? "–" : String(cell.value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={`${measurable.name}, week of ${formatDay(cell.week_start)}: ${cell.value ?? "no score"}, ${label}`}
        className={cn(
          "flex h-10 w-full min-w-14 items-center justify-end gap-1 rounded-md px-1.5 font-mono text-sm tabular-nums outline-none hover:ring-1 hover:ring-border focus-visible:ring-2 focus-visible:ring-ring/40",
          CELL_TONE[cell.status],
        )}
      >
        {value}
        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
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
          <p className="text-[13px] text-muted-foreground">Score: {value}. Observers can&apos;t edit scores.</p>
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
