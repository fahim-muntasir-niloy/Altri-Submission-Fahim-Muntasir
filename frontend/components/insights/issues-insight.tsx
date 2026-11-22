"use client";

import { CircleAlertIcon } from "lucide-react";

import { InsightCard } from "@/components/insights/insight-card";
import { IssuesByPriority } from "@/components/issues/issues-by-priority";
import { teamPageHref } from "@/components/team/team-pages";
import { useIssues } from "@/hooks/use-issues";

export function IssuesInsight({ teamId, className }: { teamId: string; className?: string }) {
  const unsolved = useIssues(teamId, "unsolved").data;
  const solved = useIssues(teamId, "solved").data;
  const highest = unsolved?.filter((issue) => issue.priority === 5).length ?? 0;

  return (
    <InsightCard
      href={teamPageHref(teamId, "issues")}
      className={className}
      icon={CircleAlertIcon}
      label="Issues"
      value={unsolved && `${unsolved.length}`}
      detail={unsolved && `unsolved · ${highest} at priority 5 · ${solved?.length ?? 0} solved`}
      chart={unsolved && unsolved.length > 0 && <IssuesByPriority issues={unsolved} stacked />}
    />
  );
}
