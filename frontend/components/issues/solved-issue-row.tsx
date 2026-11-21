import { CircleCheckIcon } from "lucide-react";

import { IssueMeta } from "@/components/issues/issue-meta";
import type { Issue } from "@/lib/api/issues";

export function SolvedIssueRow({ issue }: { issue: Issue }) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-3.5">
      <CircleCheckIcon className="mt-0.5 size-5 text-ok" aria-label="Solved" />
      <div className="min-w-0">
        <p className="font-heading leading-snug font-semibold">{issue.title}</p>
        <IssueMeta issue={issue} dateLabel="Solved" date={issue.solved_at ?? issue.created_at} />
        {issue.resolution_note && <p className="mt-2 text-sm text-body">{issue.resolution_note}</p>}
      </div>
    </li>
  );
}
