"use client";

import { ChevronRightIcon, ListTodoIcon } from "lucide-react";

import { SectionCard } from "@/components/shared/section-card";
import { CompletionSummary } from "@/components/todos/completion-summary";
import { TodoRow } from "@/components/todos/todo-row";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Skeleton } from "@/components/ui/skeleton";
import { useTodos } from "@/hooks/use-todos";

const LIST = "divide-y divide-border-soft";

export function TodosCard({ teamId }: { teamId: string }) {
  const { data, error } = useTodos(teamId);
  // Display order only: open by due date, done newest first.
  const open = (data ?? []).filter((todo) => !todo.done_at).sort((a, b) => a.due_date.localeCompare(b.due_date));
  const done = (data ?? [])
    .filter((todo) => todo.done_at)
    .sort((a, b) => (b.done_at ?? "").localeCompare(a.done_at ?? ""));

  return (
    <SectionCard icon={ListTodoIcon} title="To-Dos" meta="Due within 7 days of being added">
      <div className="grid gap-3 text-sm">
        <CompletionSummary teamId={teamId} />
        {error && <p className="text-error">{error.message}</p>}
        {!data && !error && <Skeleton className="h-40 w-full rounded-lg" />}
        {data && open.length === 0 && <p className="py-6 text-center text-muted-foreground">Nothing open.</p>}
        <ul className={LIST}>
          {open.map((todo) => (
            <TodoRow key={todo.id} teamId={teamId} todo={todo} />
          ))}
        </ul>
        {done.length > 0 && (
          <Collapsible>
            <CollapsibleTrigger className="group flex items-center gap-1 rounded-md text-[13px] font-semibold text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
              <ChevronRightIcon className="size-4 transition-transform group-data-panel-open:rotate-90" />
              Done · {done.length}
            </CollapsibleTrigger>
            <CollapsibleContent>
              <ul className={LIST}>
                {done.map((todo) => (
                  <TodoRow key={todo.id} teamId={teamId} todo={todo} />
                ))}
              </ul>
            </CollapsibleContent>
          </Collapsible>
        )}
      </div>
    </SectionCard>
  );
}
