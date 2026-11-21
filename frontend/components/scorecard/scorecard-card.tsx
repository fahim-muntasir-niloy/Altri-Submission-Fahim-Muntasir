"use client";

import { ChartColumnIcon } from "lucide-react";

import { MEASURABLE_STATUS } from "@/components/scorecard/measurable-status";
import { ScoreCell } from "@/components/scorecard/score-cell";
import { SectionCard } from "@/components/shared/section-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCanWrite } from "@/hooks/use-auth";
import { useScorecard } from "@/hooks/use-scorecard";
import { cn } from "@/lib/utils";
import { formatDay, formatGoal, formatUnit, formatWeeksSpan } from "@/lib/utils/format";

export function ScorecardCard({ teamId }: { teamId: string }) {
  const { data, error } = useScorecard(teamId);
  const canWrite = useCanWrite();

  return (
    <SectionCard
      icon={ChartColumnIcon}
      title="Scorecard"
      meta={data && `${data.weeks.length} weeks · ${formatWeeksSpan(data.weeks[0], data.current_week)}`}
    >
      {error && <p className="text-error">{error.message}</p>}
      {!data && !error && <Skeleton className="h-64 w-full rounded-lg" />}
      {data && (
        <>
          <Table className="min-w-[1080px] text-sm">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="sticky left-0 z-10 min-w-44 bg-card text-[13px]">Measurable</TableHead>
                <TableHead className="border-r border-border-soft text-[13px]">Goal</TableHead>
                {data.weeks.map((week) => {
                  const closed = week === data.last_closed_week;
                  const current = week === data.current_week;
                  return (
                    <TableHead
                      key={week}
                      className={cn(
                        "h-auto px-1.5 py-2 text-right align-bottom font-mono text-[13px] tabular-nums",
                        closed && "bg-muted",
                        (closed || current) && "font-semibold text-primary",
                      )}
                    >
                      {closed && <span className="block font-sans text-[11px]">Last closed</span>}
                      {current && <span className="block font-sans text-[11px]">This week</span>}
                      {formatDay(week)}
                    </TableHead>
                  );
                })}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.measurables.map((measurable) => {
                const unit = formatUnit(measurable.unit);
                return (
                  <TableRow key={measurable.id} className="hover:bg-transparent">
                    <TableCell className="sticky left-0 z-10 bg-card py-2.5">
                      <span className="block font-heading font-semibold">{measurable.name}</span>
                      <span className="text-[13px] text-muted-foreground">
                        {measurable.owner.name}
                        {unit && ` · ${unit}`}
                      </span>
                    </TableCell>
                    <TableCell className="border-r border-border-soft font-mono text-body tabular-nums">
                      {formatGoal(measurable.goal)}
                    </TableCell>
                    {measurable.cells.map((cell) => (
                      <TableCell
                        key={cell.week_start}
                        className={cn("p-0.5", cell.week_start === data.last_closed_week && "bg-muted")}
                      >
                        <ScoreCell teamId={teamId} measurable={measurable} cell={cell} />
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <ul className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-body">
            {Object.entries(MEASURABLE_STATUS).map(([status, { icon: Icon, label }]) => (
              <li key={status} className="flex items-center gap-1.5">
                <Icon
                  className={cn(
                    "size-3.5",
                    status === "on_track" && "text-ok",
                    status === "off_track" && "text-error",
                    status === "pending" && "text-neutral",
                  )}
                  aria-hidden="true"
                />
                {label}
                {status === "pending" && " (this week, no score yet)"}
              </li>
            ))}
            {canWrite && <li className="text-muted-foreground">Select a cell to edit its score.</li>}
          </ul>
        </>
      )}
    </SectionCard>
  );
}
