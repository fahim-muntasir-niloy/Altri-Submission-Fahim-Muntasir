"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ListPlusIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMe } from "@/hooks/use-auth";
import { useAddIssueTodo } from "@/hooks/use-issues";
import { useMembers } from "@/hooks/use-team";
import { issueTodoSchema, type IssueTodoValues } from "@/lib/schemas/issues";

type IssueTodoFormProps = { teamId: string; issueId: string; onClose: () => void };

export function IssueTodoForm({ teamId, issueId, onClose }: IssueTodoFormProps) {
  const addTodo = useAddIssueTodo(teamId);
  const owners = (useMembers(teamId).data ?? []).filter((member) => member.can_own);
  const myId = useMe().data?.user.id;
  const form = useForm<IssueTodoValues>({
    resolver: zodResolver(issueTodoSchema),
    defaultValues: { title: "", ownerId: owners.some((owner) => owner.id === myId) ? myId : "" },
  });
  const { errors } = form.formState;
  const id = `todo-${issueId}`;

  return (
    <form
      className="grid gap-3 rounded-lg bg-muted p-3"
      onSubmit={form.handleSubmit(({ title, ownerId }) =>
        addTodo.mutate({ issueId, title, ownerId }, { onSuccess: onClose }),
      )}
    >
      <Field data-invalid={errors.title ? true : undefined}>
        <FieldLabel htmlFor={id} className="text-[13px] font-semibold">
          To-Do
        </FieldLabel>
        <Input
          id={id}
          autoFocus
          autoComplete="off"
          placeholder="What needs to happen?"
          className="h-10 rounded-lg bg-background text-sm"
          aria-invalid={errors.title ? true : undefined}
          {...form.register("title")}
        />
        <FieldError errors={[errors.title]} className="text-[13px]" />
      </Field>
      <Field data-invalid={errors.ownerId ? true : undefined}>
        <FieldLabel className="text-[13px] font-semibold">Owner</FieldLabel>
        <Controller
          control={form.control}
          name="ownerId"
          render={({ field }) => (
            <Select value={field.value || null} onValueChange={(value: string | null) => field.onChange(value ?? "")}>
              <SelectTrigger aria-label="Owner" className="w-full rounded-lg bg-background text-sm data-[size=default]:h-10">
                <SelectValue placeholder="Choose an owner">
                  {(value: string | null) => owners.find((owner) => owner.id === value)?.name ?? "Choose an owner"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false} className="p-1">
                {owners.map((owner) => (
                  <SelectItem key={owner.id} value={owner.id} className="py-2 text-sm">
                    {owner.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        <FieldError errors={[errors.ownerId]} className="text-[13px]" />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={addTodo.isPending} className="h-9 rounded-lg px-3 text-sm">
          <ListPlusIcon className="size-4" />
          Add To-Do
        </Button>
        <Button type="button" variant="ghost" className="h-9 px-3 text-sm" onClick={onClose}>
          Cancel
        </Button>
        <span className="text-[13px] text-muted-foreground">Due in 7 days.</span>
      </div>
    </form>
  );
}
