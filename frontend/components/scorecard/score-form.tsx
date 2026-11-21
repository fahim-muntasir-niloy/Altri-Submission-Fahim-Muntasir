"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { EraserIcon, SaveIcon } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useClearScore, useSetScore } from "@/hooks/use-scorecard";
import type { Cell, Measurable } from "@/lib/api/scorecard";
import { scoreSchema, type ScoreValues } from "@/lib/schemas/scorecard";
import { formatUnit } from "@/lib/utils/format";

type ScoreFormProps = { teamId: string; measurable: Measurable; cell: Cell; onDone: () => void };

export function ScoreForm({ teamId, measurable, cell, onDone }: ScoreFormProps) {
  const setScore = useSetScore(teamId);
  const clearScore = useClearScore(teamId);
  const unit = formatUnit(measurable.unit);
  const form = useForm<ScoreValues>({
    resolver: zodResolver(scoreSchema),
    defaultValues: { value: cell.value === null ? "" : String(cell.value) },
  });
  const target = { measurableId: measurable.id, week: cell.week_start };
  const busy = setScore.isPending || clearScore.isPending;

  return (
    <form
      className="grid gap-3"
      onSubmit={form.handleSubmit(({ value }) =>
        setScore.mutate({ ...target, value: Number(value) }, { onSuccess: onDone }),
      )}
    >
      <Field data-invalid={form.formState.errors.value ? true : undefined}>
        <FieldLabel htmlFor="score-value" className="text-[13px] font-semibold">
          Score{unit && ` (${unit})`}
        </FieldLabel>
        <div className="flex gap-2">
          <Input
            id="score-value"
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            className="h-10 flex-1 rounded-lg font-mono text-[15px] tabular-nums"
            aria-invalid={form.formState.errors.value ? true : undefined}
            {...form.register("value")}
          />
          <Button type="submit" disabled={busy} className="h-10 rounded-lg px-3 text-sm">
            <SaveIcon className="size-4" />
            Save
          </Button>
        </div>
        <FieldError errors={[form.formState.errors.value]} className="text-[13px]" />
      </Field>
      {cell.value !== null && (
        <Button
          type="button"
          variant="ghost"
          disabled={busy}
          className="h-8 justify-self-start px-2 text-[13px] text-muted-foreground"
          onClick={() => clearScore.mutate(target, { onSuccess: onDone })}
        >
          <EraserIcon className="size-3.5" />
          Clear score
        </Button>
      )}
    </form>
  );
}
