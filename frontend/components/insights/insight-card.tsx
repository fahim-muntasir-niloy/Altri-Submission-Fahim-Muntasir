import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type InsightCardProps = {
  icon: LucideIcon;
  label: string;
  /** The headline number; undefined while loading. */
  value?: ReactNode;
  /** One line of context under the value. */
  detail?: ReactNode;
  badge?: ReactNode;
  /** Trend or breakdown along the bottom. */
  chart?: ReactNode;
};

/** A glanceable summary tile: label, headline number, one line of context, a small chart. */
export function InsightCard({ icon: Icon, label, value, detail, badge, chart }: InsightCardProps) {
  return (
    <Card className="min-w-0 gap-3 rounded-xl px-5 py-5 text-sm shadow-card ring-border">
      <div className="flex items-center gap-2 text-[13px] font-semibold text-muted-foreground">
        <span className="grid size-7 place-items-center rounded-lg bg-label text-primary">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        {label}
      </div>
      {value === undefined ? (
        <Skeleton className="h-16 w-full rounded-lg" />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-heading text-[28px] leading-none font-semibold tabular-nums">{value}</span>
            {badge}
          </div>
          {detail && <p className="text-[13px] text-body tabular-nums">{detail}</p>}
        </>
      )}
      {chart && <div className="mt-auto h-14">{chart}</div>}
    </Card>
  );
}
