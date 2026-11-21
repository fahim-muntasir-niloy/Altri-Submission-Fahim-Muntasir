import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type Tone = "ok" | "warning" | "error" | "neutral";

const TONES: Record<Tone, string> = {
  ok: "bg-ok-bg text-ok",
  warning: "bg-warning-bg text-warning",
  error: "bg-error-bg text-error",
  neutral: "bg-neutral-bg text-neutral",
};

/** DESIGN.md status pill: colour + icon + word, never colour alone. */
export function StatusBadge({ tone, icon: Icon, children }: { tone: Tone; icon: LucideIcon; children: ReactNode }) {
  return (
    <Badge className={cn("h-6 gap-1.5 px-2.5 text-[13px] [&>svg]:size-3.5!", TONES[tone])}>
      <Icon aria-hidden="true" />
      {children}
    </Badge>
  );
}
