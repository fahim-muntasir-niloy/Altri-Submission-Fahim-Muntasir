"use client";

import { CheckCheckIcon, ListPlusIcon } from "lucide-react";
import { useState } from "react";

import { IssueMeta } from "@/components/issues/issue-meta";
import { IssueTodoForm } from "@/components/issues/issue-todo-form";
import { PrioritySelect } from "@/components/issues/priority-select";
import { SolveIssueForm } from "@/components/issues/solve-issue-form";
import { Button } from "@/components/ui/button";
import { useCanWrite } from "@/hooks/use-auth";
import { useSetIssuePriority } from "@/hooks/use-issues";
import type { Issue } from "@/lib/api/issues";
import { PRIORITY_NONE, toPriority } from "@/lib/schemas/issues";

/** Priority | title + meta | actions, all centred on the title block; an open form spans below. */
export function IssueRow({ teamId, issue }: { teamId: string; issue: Issue }) {
  const canWrite = useCanWrite();
  const setPriority = useSetIssuePriority(teamId);
  const [panel, setPanel] = useState<"solve" | "todo" | null>(null);
  const close = () => setPanel(null);

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-3 py-3.5 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
      <PrioritySelect
        compact
        value={issue.priority === null ? PRIORITY_NONE : String(issue.priority)}
        disabled={!canWrite || setPriority.isPending}
        onChange={(value) => setPriority.mutate({ issueId: issue.id, priority: toPriority(value) })}
      />
      <div className="min-w-0">
        <p className="font-heading leading-snug font-semibold">{issue.title}</p>
        <IssueMeta issue={issue} dateLabel="Opened" date={issue.created_at} />
      </div>
      {canWrite && (
        <div className="col-start-2 flex gap-1.5 sm:col-start-3">
          <Button
            variant="outline"
            className="h-8 rounded-lg px-2.5 text-[13px]"
            aria-expanded={panel === "solve"}
            onClick={() => setPanel(panel === "solve" ? null : "solve")}
          >
            <CheckCheckIcon className="size-3.5" />
            Solve
          </Button>
          <Button
            variant="outline"
            className="h-8 rounded-lg px-2.5 text-[13px]"
            aria-expanded={panel === "todo"}
            onClick={() => setPanel(panel === "todo" ? null : "todo")}
          >
            <ListPlusIcon className="size-3.5" />
            To-Do
          </Button>
        </div>
      )}
      {panel && (
        <div className="col-start-2 sm:col-end-4">
          {panel === "solve" ? (
            <SolveIssueForm teamId={teamId} issueId={issue.id} onClose={close} />
          ) : (
            <IssueTodoForm teamId={teamId} issueId={issue.id} onClose={close} />
          )}
        </div>
      )}
    </li>
  );
}
