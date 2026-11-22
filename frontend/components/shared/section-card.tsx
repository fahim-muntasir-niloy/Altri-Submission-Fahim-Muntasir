import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type SectionCardProps = {
  icon: LucideIcon;
  title: string;
  /** Small text under the title, e.g. the period the section covers. */
  meta?: ReactNode;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** A page section: icon + H2 + meta on top, content below (DESIGN.md card). */
export function SectionCard({ icon: Icon, title, meta, action, className, children }: SectionCardProps) {
  return (
    <Card className={cn("min-w-0 gap-5 rounded-xl py-6 text-sm shadow-card ring-border", className)}>
      <CardHeader className="px-6">
        <CardTitle className="flex items-center gap-2.5 text-xl font-semibold">
          <span className="grid size-8 place-items-center rounded-lg bg-label text-primary">
            <Icon className="size-[18px]" aria-hidden="true" />
          </span>
          {title}
        </CardTitle>
        {meta && <p className="text-[13px] text-muted-foreground tabular-nums">{meta}</p>}
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent className="px-6">{children}</CardContent>
    </Card>
  );
}
