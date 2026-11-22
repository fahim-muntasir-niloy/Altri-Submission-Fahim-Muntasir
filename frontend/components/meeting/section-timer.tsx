"use client";

import { AlarmClockIcon, TimerIcon } from "lucide-react";

import type { ReceivedMeeting } from "@/hooks/use-meeting";
import { useTicker } from "@/hooks/use-ticker";
import { cn } from "@/lib/utils";
import { formatClock } from "@/lib/utils/format";

/**
 * Time in the current section, from the server's clock: its own elapsed time when it sent
 * this state, plus the time this browser has waited since. Over its minutes it turns red
 * and says so; it never moves the meeting on.
 */
export function SectionTimer({ state }: { state: ReceivedMeeting }) {
  const tick = useTicker();
  const { meeting, receivedAt } = state;
  const item = meeting.agenda.find((entry) => entry.section === meeting.section);
  if (!item || !meeting.section_started_at) return null;

  const atServer = Date.parse(meeting.server_now) - Date.parse(meeting.section_started_at);
  // Before the first tick (or on the server) `tick` is 0; never count backwards.
  const elapsed = atServer + Math.max(0, tick - receivedAt);
  const limit = item.minutes * 60_000;
  const over = elapsed > limit;

  return (
    <div className="grid justify-items-start gap-1 lg:justify-items-end" role="timer" aria-live="off">
      <span
        className={cn(
          "font-sans text-[56px] leading-none font-semibold tracking-tight tabular-nums sm:text-[64px]",
          over && "text-error",
        )}
      >
        {formatClock(elapsed)}
      </span>
      {over ? (
        <span className="flex items-center gap-1.5 text-sm font-semibold text-error tabular-nums">
          <AlarmClockIcon className="size-4" aria-hidden="true" />
          Over time by {formatClock(elapsed - limit)}
        </span>
      ) : (
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground tabular-nums">
          <TimerIcon className="size-4" aria-hidden="true" />
          of {formatClock(limit)}
        </span>
      )}
    </div>
  );
}
