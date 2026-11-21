"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCheckIcon } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { useSolveIssue } from "@/hooks/use-issues";
import { solveIssueSchema, type SolveIssueValues } from "@/lib/schemas/issues";

type SolveIssueFormProps = { teamId: string; issueId: string; onClose: () => void };

export function SolveIssueForm({ teamId, issueId, onClose }: SolveIssueFormProps) {
  const solve = useSolveIssue(teamId);
  const form = useForm<SolveIssueValues>({ resolver: zodResolver(solveIssueSchema), defaultValues: { note: "" } });
  const noteError = form.formState.errors.note;
  const id = `solve-${issueId}`;

  return (
    <form
      className="grid gap-3 rounded-lg bg-muted p-3"
      onSubmit={form.handleSubmit(({ note }) => solve.mutate({ issueId, note }, { onSuccess: onClose }))}
    >
      <Field data-invalid={noteError ? true : undefined}>
        <FieldLabel htmlFor={id} className="text-[13px] font-semibold">
          Resolution note
        </FieldLabel>
        <Textarea
          id={id}
          autoFocus
          placeholder="What did the team decide?"
          className="min-h-20 rounded-lg bg-background text-sm"
          aria-invalid={noteError ? true : undefined}
          {...form.register("note")}
        />
        <FieldError errors={[noteError]} className="text-[13px]" />
      </Field>
      <div className="flex gap-2">
        <Button type="submit" disabled={solve.isPending} className="h-9 rounded-lg px-3 text-sm">
          <CheckCheckIcon className="size-4" />
          Mark solved
        </Button>
        <Button type="button" variant="ghost" className="h-9 px-3 text-sm" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
