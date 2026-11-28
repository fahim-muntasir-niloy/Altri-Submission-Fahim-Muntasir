"use client";

import { StarIcon } from "lucide-react";
import { useState, type KeyboardEvent } from "react";

import { cn } from "@/lib/utils";

const MAX = 10;
const SCORES = Array.from({ length: MAX }, (_, index) => index + 1);

const STEP: Record<string, (score: number) => number> = {
  ArrowRight: (score) => Math.min(score + 1, MAX),
  ArrowUp: (score) => Math.min(score + 1, MAX),
  ArrowLeft: (score) => Math.max(score - 1, 1),
  ArrowDown: (score) => Math.max(score - 1, 1),
  Home: () => 1,
  End: () => MAX,
};

type StarRatingProps = {
  value: number | undefined;
  onChange: (value: number) => void;
  className?: string;
};

/**
 * A 1–10 rating as ten stars: a radio group, so arrow keys move and select like any radio
 * set. Hover previews a score before it's saved. Focus doesn't: a dialog focuses the first
 * star on open, which would look like a rating of 1. Stars stay enabled while a save
 * is in flight (disabling them would drop keyboard focus); the server keeps the last one.
 */
export function StarRating({ value, onChange, className }: StarRatingProps) {
  const [preview, setPreview] = useState<number | null>(null);
  const shown = preview ?? value ?? 0;
  // One tab stop for the group: the chosen star, or the first one.
  const tabStop = value ?? 1;

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, score: number) {
    const step = STEP[event.key];
    if (!step) return;
    event.preventDefault();
    const next = step(score);
    const star = event.currentTarget.parentElement?.children[next - 1];
    if (star instanceof HTMLElement) star.focus();
    onChange(next);
  }

  return (
    <div className={cn("grid justify-items-center gap-2", className)}>
      <div
        role="radiogroup"
        aria-label="Your rating, 1 to 10"
        className="flex items-center"
        onPointerLeave={() => setPreview(null)}
      >
        {SCORES.map((score) => (
          <button
            key={score}
            type="button"
            role="radio"
            aria-checked={value === score}
            aria-label={`${score} of ${MAX}`}
            tabIndex={score === tabStop ? 0 : -1}
            onClick={() => onChange(score)}
            onPointerEnter={() => setPreview(score)}
            onKeyDown={(event) => onKeyDown(event, score)}
            className="grid size-7 place-items-center rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:size-9"
          >
            <StarIcon
              aria-hidden="true"
              className={cn(
                "size-6 transition-colors sm:size-7",
                score <= shown ? "fill-primary text-primary" : "text-muted-foreground/50",
              )}
            />
          </button>
        ))}
      </div>
      <p className="text-sm text-body tabular-nums" aria-live="polite">
        {shown ? (
          <>
            <span className="font-heading text-lg font-semibold text-foreground">{shown}</span> of {MAX}
          </>
        ) : (
          "Not rated yet"
        )}
      </p>
    </div>
  );
}
