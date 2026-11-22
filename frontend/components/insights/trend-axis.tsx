import { formatDay } from "@/lib/utils/format";

/** First and last week under a trend, so the chart has a time scale without a full axis. */
export function TrendAxis({ from, to }: { from: string; to: string }) {
  return (
    <div className="mt-1 flex justify-between text-xs text-muted-foreground tabular-nums">
      <span>{formatDay(from)}</span>
      <span>{formatDay(to)}</span>
    </div>
  );
}

/** Text style for a reference line's label, in the muted ink (never the series colour). */
export const REFERENCE_LABEL = {
  fill: "var(--muted-foreground)",
  fontSize: 12,
} as const;
