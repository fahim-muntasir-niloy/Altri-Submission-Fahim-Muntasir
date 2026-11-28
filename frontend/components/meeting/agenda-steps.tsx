"use client";

import { CheckIcon } from "lucide-react";

import { SECTION_INFO } from "@/components/meeting/sections";
import type { AgendaItem, Section } from "@/lib/api/meetings";
import { cn } from "@/lib/utils";

type AgendaStepsProps = {
  agenda: AgendaItem[];
  current: Section | null;
  /** Set for the facilitator: steps become buttons that move the meeting there. */
  onSelect?: (section: Section) => void;
  disabled?: boolean;
};

/** The three sections with their minutes: done ones ticked, the current one filled. */
export function AgendaSteps({ agenda, current, onSelect, disabled }: AgendaStepsProps) {
  const currentIndex = agenda.findIndex((item) => item.section === current);

  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Agenda">
      {agenda.map((item, index) => {
        const { title, icon: Icon } = SECTION_INFO[item.section];
        const isCurrent = index === currentIndex;
        const done = index < currentIndex;
        const content = (
          <>
            <span
              className={cn(
                // Hidden on phones: three steps share ~340px, and the names matter more than the icons.
                "hidden size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold sm:grid",
                isCurrent && "border-transparent bg-primary-foreground text-primary",
                done && "border-transparent bg-ok-bg text-ok",
                !isCurrent && !done && "border-border text-muted-foreground",
              )}
            >
              {done ? (
                <CheckIcon className="size-4" aria-hidden="true" />
              ) : (
                <Icon className="size-3.5" aria-hidden="true" />
              )}
            </span>
            <span className="grid min-w-0 text-left leading-tight">
              <span className="truncate font-heading text-[15px] font-semibold">{title}</span>
              <span
                className={cn(
                  "text-xs tabular-nums",
                  isCurrent ? "text-primary-foreground/80" : "text-muted-foreground",
                )}
              >
                {item.minutes} min
              </span>
            </span>
          </>
        );
        const className = cn(
          "flex min-w-0 items-center gap-2.5 rounded-lg border px-2.5 py-2.5 sm:px-3",
          isCurrent ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
        );
        return (
          <li key={item.section} aria-current={isCurrent ? "step" : undefined}>
            {onSelect ? (
              <button
                type="button"
                disabled={disabled || isCurrent}
                onClick={() => onSelect(item.section)}
                aria-label={`Go to ${title}`}
                className={cn(
                  className,
                  "w-full outline-none focus-visible:ring-2 focus-visible:ring-ring/40 enabled:hover:border-primary/50",
                )}
              >
                {content}
              </button>
            ) : (
              <div className={className}>{content}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
