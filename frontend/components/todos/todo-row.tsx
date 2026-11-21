"use client";

import { CalendarIcon, CircleAlertIcon, TriangleAlertIcon, UserRoundIcon } from "lucide-react";

import { StatusBadge } from "@/components/shared/status-badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useCanWrite } from "@/hooks/use-auth";
import { useSetTodoDone } from "@/hooks/use-todos";
import type { Todo } from "@/lib/api/todos";
import { cn } from "@/lib/utils";
import { formatDay, formatTimestampDay } from "@/lib/utils/format";

export function TodoRow({ teamId, todo }: { teamId: string; todo: Todo }) {
  const canWrite = useCanWrite();
  const setDone = useSetTodoDone(teamId);
  const done = todo.done_at !== null;

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 py-3">
      <Checkbox
        className="mt-0.5 size-5"
        checked={done}
        disabled={!canWrite || setDone.isPending}
        aria-label={done ? `Mark ${todo.title} not done` : `Mark ${todo.title} done`}
        onCheckedChange={(checked) => setDone.mutate({ todoId: todo.id, done: checked })}
      />
      <div className="min-w-0">
        <p className={cn("font-heading leading-snug font-semibold", done && "font-medium text-muted-foreground line-through")}>
          {todo.title}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <UserRoundIcon className="size-3.5" aria-hidden="true" />
            {todo.owner.name}
          </span>
          {todo.done_at && <span className="tabular-nums">Done {formatTimestampDay(todo.done_at)}</span>}
          {todo.source_issue && (
            <span className="flex items-center gap-1 rounded-md bg-label px-2 py-0.5 font-medium text-primary">
              <CircleAlertIcon className="size-3.5" aria-hidden="true" />
              {todo.source_issue.title}
            </span>
          )}
        </div>
      </div>
      <div className="grid justify-items-end gap-1 text-[13px] text-body">
        <span className="flex items-center gap-1 font-mono whitespace-nowrap tabular-nums">
          <CalendarIcon className="size-3.5" aria-hidden="true" />
          Due {formatDay(todo.due_date)}
        </span>
        {todo.overdue && (
          <StatusBadge tone="warning" icon={TriangleAlertIcon}>
            Overdue
          </StatusBadge>
        )}
      </div>
    </li>
  );
}
