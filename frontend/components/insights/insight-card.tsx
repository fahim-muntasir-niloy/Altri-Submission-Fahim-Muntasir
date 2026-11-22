import { ArrowUpRightIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type InsightCardProps = {
  icon: LucideIcon;
  label: string;
  /** The page this card summarises; the whole card links there. */
  href: string;
  /** The headline number; undefined while loading. */
  value?: ReactNode;
  /** One line of context under the value. */
  detail?: ReactNode;
  badge?: ReactNode;
  /** Trend or breakdown along the bottom. */
  chart?: ReactNode;
  /** Grid placement (bento spans). */
  className?: string;
};

/** A glanceable summary tile: label, headline number, one line of context, a small chart. Opens its page. */
export function InsightCard({ icon: Icon, label, href, value, detail, badge, chart, className }: InsightCardProps) {
  return (
    <Link
      href={href}
      aria-label={`Open ${label}`}
      className={cn(
        "group/insight flex min-w-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
        className,
      )}
    >
      <Card className="min-w-0 flex-1 gap-4 rounded-xl px-6 py-6 text-sm shadow-card ring-border transition-shadow group-hover/insight:ring-primary/40">
        <div className="flex items-center gap-2.5 text-[15px] font-semibold text-muted-foreground">
          <span className="grid size-9 place-items-center rounded-lg bg-label text-primary">
            <Icon className="size-[18px]" aria-hidden="true" />
          </span>
          {label}
          <span className="ml-auto flex items-center gap-1 text-[13px] text-muted-foreground transition-colors group-hover/insight:text-primary">
            Open
            <ArrowUpRightIcon className="size-4" aria-hidden="true" />
          </span>
        </div>
        {value === undefined ? (
          <Skeleton className="h-24 w-full rounded-lg" />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-heading text-[40px] leading-none font-semibold tabular-nums">{value}</span>
              {badge}
            </div>
            {detail && <p className="text-sm text-body tabular-nums">{detail}</p>}
          </>
        )}
        {chart && <div className="mt-auto">{chart}</div>}
      </Card>
    </Link>
  );
}
