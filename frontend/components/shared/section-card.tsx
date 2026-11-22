import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type SectionCardProps = {
  /** Anchor id the sidebar links to (see team-sections). */
  id?: string;
  icon: LucideIcon;
  title: string;
  /** Small text under the title, e.g. the period the section covers. */
  meta?: ReactNode;
  action?: ReactNode;
  /**
   * `primary` is the page's main section (bigger title), `default` a regular card,
   * `flat` a section straight on the page with no card around it. Mixing them keeps
   * the page from reading as a stack of identical boxes.
   */
  variant?: "primary" | "default" | "flat";
  className?: string;
  children: ReactNode;
};

function Title({ icon: Icon, title, primary }: { icon: LucideIcon; title: string; primary: boolean }) {
  return (
    <CardTitle className={cn("flex items-center gap-2.5 font-semibold", primary ? "text-2xl" : "text-xl")}>
      <span className={cn("grid place-items-center rounded-lg bg-label text-primary", primary ? "size-9" : "size-8")}>
        <Icon className={primary ? "size-5" : "size-[18px]"} aria-hidden="true" />
      </span>
      {title}
    </CardTitle>
  );
}

/** A page section: icon + H2 + meta on top, content below (DESIGN.md card). */
export function SectionCard({
  id,
  icon,
  title,
  meta,
  action,
  variant = "default",
  className,
  children,
}: SectionCardProps) {
  const metaLine = meta && <p className="text-[13px] text-muted-foreground tabular-nums">{meta}</p>;

  if (variant === "flat") {
    return (
      <section id={id} className={cn("grid min-w-0 scroll-mt-20 gap-3 text-sm", className)}>
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <div className="grid gap-1">
            <Title icon={icon} title={title} primary={false} />
            {metaLine}
          </div>
          {action}
        </div>
        {children}
      </section>
    );
  }

  return (
    <Card
      id={id}
      className={cn("min-w-0 scroll-mt-20 gap-5 rounded-xl py-6 text-sm shadow-card ring-border", className)}
    >
      <CardHeader className="px-6">
        <Title icon={icon} title={title} primary={variant === "primary"} />
        {metaLine}
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent className="px-6">{children}</CardContent>
    </Card>
  );
}
