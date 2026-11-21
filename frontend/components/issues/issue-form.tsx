"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";

import { PrioritySelect } from "@/components/issues/priority-select";
import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useCreateIssue } from "@/hooks/use-issues";
import { issueSchema, PRIORITY_NONE, toPriority, type IssueValues } from "@/lib/schemas/issues";

export function IssueForm({ teamId }: { teamId: string }) {
  const createIssue = useCreateIssue(teamId);
  const form = useForm<IssueValues>({
    resolver: zodResolver(issueSchema),
    defaultValues: { title: "", priority: PRIORITY_NONE },
  });
  const titleError = form.formState.errors.title;

  return (
    <form
      className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
      onSubmit={form.handleSubmit(({ title, priority }) =>
        createIssue.mutate({ title, priority: toPriority(priority) }, { onSuccess: () => form.reset() }),
      )}
    >
      <Field data-invalid={titleError ? true : undefined}>
        <Input
          placeholder="Add an Issue"
          aria-label="Issue title"
          autoComplete="off"
          className="h-10 rounded-lg text-sm"
          aria-invalid={titleError ? true : undefined}
          {...form.register("title")}
        />
        <FieldError errors={[titleError]} className="text-[13px]" />
      </Field>
      <Controller
        control={form.control}
        name="priority"
        render={({ field }) => <PrioritySelect value={field.value} onChange={field.onChange} className="w-40" />}
      />
      <Button type="submit" disabled={createIssue.isPending} className="h-10 rounded-lg px-4 text-sm">
        <PlusIcon className="size-4" />
        Add
      </Button>
    </form>
  );
}
