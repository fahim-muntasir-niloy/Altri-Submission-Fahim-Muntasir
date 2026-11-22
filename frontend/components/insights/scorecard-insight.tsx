"use client";

import { ChartColumnIcon, CheckIcon, XIcon } from "lucide-react";
import { Line, LineChart, ReferenceLine, Tooltip, YAxis } from "recharts";

import { InsightCard } from "@/components/insights/insight-card";
import { REFERENCE_LABEL, TrendAxis } from "@/components/insights/trend-axis";
import { TrendTooltip } from "@/components/insights/trend-tooltip";
import { StatusBadge } from "@/components/shared/status-badge";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { teamPageHref } from "@/components/team/team-pages";
import { useScorecard } from "@/hooks/use-scorecard";
import type { Scorecard } from "@/lib/api/scorecard";
import { formatDay } from "@/lib/utils/format";

type Point = { week: string; onTrack: number; total: number };

const CONFIG = {
  onTrack: { label: "On track", color: "var(--chart-1)" },
} satisfies ChartConfig;

/** Measurables on track per closed week, counted from the statuses the API returns. */
function onTrackByWeek(scorecard: Scorecard): Point[] {
  const closedWeeks = scorecard.weeks.filter((week) => week !== scorecard.current_week);
  return closedWeeks.map((week) => ({
    week,
    total: scorecard.measurables.length,
    onTrack: scorecard.measurables.filter(
      (measurable) => measurable.cells.find((cell) => cell.week_start === week)?.status === "on_track",
    ).length,
  }));
}

export function ScorecardInsight({ teamId, className }: { teamId: string; className?: string }) {
  const { data } = useScorecard(teamId);
  const points = data ? onTrackByWeek(data) : [];
  const last = points.at(-1);
  const offTrack = last ? last.total - last.onTrack : 0;

  return (
    <InsightCard
      href={teamPageHref(teamId, "scorecard")}
      className={className}
      icon={ChartColumnIcon}
      label="Scorecard"
      value={last && `${last.onTrack} of ${last.total}`}
      badge={
        last &&
        (offTrack > 0 ? (
          <StatusBadge tone="error" icon={XIcon}>
            {offTrack} off track
          </StatusBadge>
        ) : (
          <StatusBadge tone="ok" icon={CheckIcon}>
            All on track
          </StatusBadge>
        ))
      }
      detail={last && `on track last closed week (${formatDay(last.week)}) · trend over ${points.length} weeks`}
      chart={
        last && (
          <>
            <ChartContainer
              config={CONFIG}
              className="aspect-auto h-36 w-full"
              initialDimension={{ width: 560, height: 144 }}
            >
              <LineChart data={points} margin={{ top: 18, right: 6, bottom: 6, left: 6 }}>
                <YAxis hide domain={[0, last.total]} />
                {/* The goal: every Measurable on track. */}
                <ReferenceLine
                  y={last.total}
                  stroke="var(--muted-foreground)"
                  strokeDasharray="3 3"
                  label={{
                    ...REFERENCE_LABEL,
                    value: `Goal: all ${last.total}`,
                    position: "insideTopLeft",
                    dy: -16,
                  }}
                />
                <Tooltip
                  cursor={{ stroke: "var(--border)" }}
                  content={
                    <TrendTooltip<Point>
                      describe={(point) => ({
                        title: `Week of ${formatDay(point.week)}`,
                        detail: `${point.onTrack} of ${point.total} on track`,
                      })}
                    />
                  }
                />
                <Line
                  dataKey="onTrack"
                  type="monotone"
                  stroke="var(--color-onTrack)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ChartContainer>
            <TrendAxis from={points[0].week} to={last.week} />
          </>
        )
      }
    />
  );
}
