type TrendTooltipProps<T> = {
  // Filled in by Recharts when it renders the tooltip.
  active?: boolean;
  payload?: { payload: T }[];
  describe: (point: T) => { title: string; detail: string };
};

/** Small hover card for the insight trends: the week, then one line of detail. */
export function TrendTooltip<T>({ active, payload, describe }: TrendTooltipProps<T>) {
  const point = payload?.[0]?.payload;
  if (!active || point === undefined) return null;
  const { title, detail } = describe(point);
  return (
    <div className="grid gap-0.5 rounded-lg border border-border bg-popover px-3 py-2 text-[13px] whitespace-nowrap text-popover-foreground shadow-card">
      <span className="font-semibold">{title}</span>
      <span className="text-body tabular-nums">{detail}</span>
    </div>
  );
}
