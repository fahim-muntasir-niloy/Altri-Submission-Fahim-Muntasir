import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export type Segment = {
  key: string;
  label: string;
  count: number;
  /** A CSS colour (token var) for the segment fill. */
  color: string;
  /** Names shown on hover, e.g. the Rocks or Issues in this segment. */
  items: string[];
};

/** One horizontal bar split by count, each part with a hover list; a legend with counts below. */
export function SegmentBar({ segments, label }: { segments: Segment[]; label: string }) {
  const shown = segments.filter((segment) => segment.count > 0);
  return (
    <div className="grid gap-2">
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={label}>
        {shown.map((segment) => (
          <Tooltip key={segment.key}>
            <TooltipTrigger
              render={<span />}
              className="h-full min-w-1.5 first:rounded-l-full last:rounded-r-full"
              style={{ flexGrow: segment.count, background: segment.color }}
            />
            <TooltipContent
              // The arrow is the popup's last child; match it to the popover surface.
              className="grid max-w-64 gap-0.5 bg-popover px-3 py-2 text-[13px] text-popover-foreground shadow-card ring-1 ring-border [&>:last-child]:bg-popover [&>:last-child]:fill-popover"
            >
              <span className="font-semibold">
                {segment.label} · {segment.count}
              </span>
              {segment.items.map((item) => (
                <span key={item} className="truncate text-body">
                  {item}
                </span>
              ))}
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
        {segments.map((segment) => (
          <li key={segment.key} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2 rounded-full" style={{ background: segment.color }} />
            {segment.label}
            <span className="font-semibold text-foreground tabular-nums">{segment.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
