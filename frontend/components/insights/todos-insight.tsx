"use client";

import { CheckIcon, ListTodoIcon, MinusIcon, XIcon } from "lucide-react";
import { Bar, BarChart, ReferenceLine, Tooltip, YAxis } from "recharts";

import { InsightCard } from "@/components/insights/insight-card";
import { REFERENCE_LABEL, TrendAxis } from "@/components/insights/trend-axis";
import { TrendTooltip } from "@/components/insights/trend-tooltip";
import { StatusBadge } from "@/components/shared/status-badge";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { teamPageHref } from "@/components/team/team-pages";
import { useCompletion, useCompletionWeeks, useTodos } from "@/hooks/use-todos";
import type { Completion } from "@/lib/api/todos";
import { formatDay } from "@/lib/utils/format";

const CONFIG = {
  rate: { label: "Completion", color: "var(--chart-1)" },
} satisfies ChartConfig;

function describe(week: Completion) {
  return {
    title: `Week of ${formatDay(week.week_start)}`,
    detail:
      week.due === 0
        ? "Nothing was due"
        : `${week.done} of ${week.due} done · ${week.rate_percent}% · ${week.meets_target ? "meets" : "below"} 90%`,
  };
}

export function TodosInsight({ teamId, className }: { teamId: string; className?: string }) {
  const completion = useCompletion(teamId).data;
  const todos = useTodos(teamId).data;
  // Closed weeks only: the current week is still running, so its rate isn't final.
  const weeks = useCompletionWeeks(teamId).data?.slice(0, -1);
  const open = todos?.filter((todo) => !todo.done_at) ?? [];
  const overdue = open.filter((todo) => todo.overdue).length;

  return (
    <InsightCard
      href={teamPageHref(teamId, "todos")}
      className={className}
      icon={ListTodoIcon}
      label="To-Dos"
      value={completion && (completion.rate_percent === null ? "–" : `${completion.rate_percent}%`)}
      badge={
        completion &&
        (completion.meets_target === null ? (
          <StatusBadge tone="neutral" icon={MinusIcon}>
            Nothing due
          </StatusBadge>
        ) : completion.meets_target ? (
          <StatusBadge tone="ok" icon={CheckIcon}>
            Meets 90%
          </StatusBadge>
        ) : (
          <StatusBadge tone="error" icon={XIcon}>
            Below 90%
          </StatusBadge>
        ))
      }
      detail={todos && `done last closed week · ${open.length} open, ${overdue} overdue`}
      chart={
        weeks &&
        weeks.length > 0 && (
          <>
            <ChartContainer
              config={CONFIG}
              className="aspect-auto h-24 w-full"
              initialDimension={{ width: 280, height: 96 }}
            >
              <BarChart data={weeks} margin={{ top: 18, right: 2, bottom: 0, left: 2 }} barCategoryGap={3}>
                <YAxis hide domain={[0, 100]} />
                <ReferenceLine
                  y={90}
                  stroke="var(--muted-foreground)"
                  strokeDasharray="3 3"
                  ifOverflow="extendDomain"
                  label={{
                    ...REFERENCE_LABEL,
                    value: "Target 90%",
                    position: "insideTopLeft",
                    dy: -16,
                  }}
                />
                <Tooltip cursor={{ fill: "var(--muted)" }} content={<TrendTooltip<Completion> describe={describe} />} />
                <Bar dataKey="rate_percent" fill="var(--color-rate)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ChartContainer>
            <TrendAxis from={weeks[0].week_start} to={weeks[weeks.length - 1].week_start} />
          </>
        )
      }
    />
  );
}
