"use client";

import { FlagIcon } from "lucide-react";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PRIORITY_NONE } from "@/lib/schemas/issues";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "5", label: "5 · Highest" },
  { value: "4", label: "4" },
  { value: "3", label: "3" },
  { value: "2", label: "2" },
  { value: "1", label: "1 · Lowest" },
  { value: PRIORITY_NONE, label: "No priority" },
];

type PrioritySelectProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  /** Compact: just the number in a square, for list rows. */
  compact?: boolean;
  className?: string;
};

export function PrioritySelect({ value, onChange, disabled, compact = false, className }: PrioritySelectProps) {
  const label = OPTIONS.find((option) => option.value === value)?.label ?? "No priority";
  return (
    <Select value={value} onValueChange={(next: string | null) => next && onChange(next)} disabled={disabled}>
      <SelectTrigger
        aria-label={`Priority: ${label}`}
        className={cn(
          "rounded-lg bg-background text-sm tabular-nums data-[size=default]:h-10",
          compact && "w-14 justify-center gap-1 px-1.5 font-semibold data-[size=default]:h-9 [&>svg:last-child]:hidden",
          className,
        )}
      >
        <FlagIcon className={cn("size-3.5", value === PRIORITY_NONE ? "text-muted-foreground" : "text-primary")} />
        <SelectValue>{() => (compact ? (value === PRIORITY_NONE ? "–" : value) : label)}</SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="start" className="min-w-40 p-1">
        {OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value} className="py-2 text-sm">
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
