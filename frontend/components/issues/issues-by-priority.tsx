"use client";

import { Cell, Pie, PieChart } from "recharts";

import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import type { Issue } from "@/lib/api/issues";
import { cn } from "@/lib/utils";

type SliceKey = keyof typeof CONFIG;
type Slice = { key: SliceKey; label: string; count: number; titles: string[] };

const SLICES: { key: SliceKey; priority: number | null; label: string }[] = [
  { key: "p5", priority: 5, label: "Priority 5 · Highest" },
  { key: "p4", priority: 4, label: "Priority 4" },
  { key: "p3", priority: 3, label: "Priority 3" },
  { key: "p2", priority: 2, label: "Priority 2" },
  { key: "p1", priority: 1, label: "Priority 1 · Lowest" },
  { key: "none", priority: null, label: "No priority" },
];

// Colours are the --priority-* tokens in globals.css (an ordinal one-hue ramp that flips
// in dark mode), shared by the slices and the legend.
const CONFIG = {
  p5: { label: "Priority 5", color: "var(--priority-5)" },
  p4: { label: "Priority 4", color: "var(--priority-4)" },
  p3: { label: "Priority 3", color: "var(--priority-3)" },
  p2: { label: "Priority 2", color: "var(--priority-2)" },
  p1: { label: "Priority 1", color: "var(--priority-1)" },
  none: { label: "No priority", color: "var(--priority-none)" },
} satisfies ChartConfig;

function toSlices(issues: Issue[]): Slice[] {
  return SLICES.map(({ key, priority, label }) => {
    const matching = issues.filter((issue) => issue.priority === priority);
    return { key, label, count: matching.length, titles: matching.map((issue) => issue.title) };
  });
}

function plural(count: number): string {
  return `${count} ${count === 1 ? "Issue" : "Issues"}`;
}

function SliceTooltip({ active, payload }: { active?: boolean; payload?: { payload: Slice }[] }) {
  const slice = payload?.[0]?.payload;
  if (!active || !slice) return null;
  return (
    <div className="grid w-60 gap-1.5 rounded-lg border border-border bg-popover px-3 py-2 text-[13px] text-popover-foreground shadow-card">
      <div className="flex items-center gap-2 font-semibold">
        <span className="size-2.5 rounded-sm" style={{ background: CONFIG[slice.key].color }} />
        <span className="whitespace-nowrap">{slice.label}</span>
        <span className="ml-auto pl-3 whitespace-nowrap text-muted-foreground tabular-nums">{plural(slice.count)}</span>
      </div>
      <ul className="grid gap-0.5 text-body">
        {slice.titles.map((title) => (
          <li key={title} className="truncate">
            {title}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Unsolved Issues by priority: a donut (hover a slice for its Issues) and a legend with counts.
 * `stacked` puts a larger donut above the legend, for a tall card.
 */
export function IssuesByPriority({ issues, stacked = false }: { issues: Issue[]; stacked?: boolean }) {
  const size = stacked ? 208 : 128;
  const slices = toSlices(issues);
  const shown = slices.filter((slice) => slice.count > 0);

  return (
    <div className={cn("flex items-center gap-4", stacked && "flex-col gap-6")}>
      <ChartContainer
        config={CONFIG}
        className="aspect-square shrink-0"
        style={{ width: size, height: size }}
        initialDimension={{ width: size, height: size }}
      >
        <PieChart>
          <ChartTooltip
            cursor={false}
            allowEscapeViewBox={{ x: true, y: true }}
            wrapperStyle={{ zIndex: 20 }}
            content={<SliceTooltip />}
          />
          <Pie
            data={shown}
            dataKey="count"
            nameKey="label"
            innerRadius={size * 0.3}
            outerRadius={size * 0.48}
            cornerRadius={3}
            stroke="var(--card)"
            strokeWidth={2}
            isAnimationActive={false}
          >
            {shown.map((slice) => (
              <Cell key={slice.key} fill={CONFIG[slice.key].color} />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <ul
        className={cn("grid min-w-0 flex-1 gap-1 text-[13px]", stacked && "w-full flex-none gap-1.5 text-sm")}
        aria-label="Unsolved Issues by priority"
      >
        {slices.map((slice) => (
          <li key={slice.key} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full"
              style={{ background: CONFIG[slice.key].color }}
            />
            <span className={slice.count === 0 ? "text-muted-foreground" : "text-body"}>{slice.label}</span>
            <span className="ml-auto font-semibold tabular-nums">{slice.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
