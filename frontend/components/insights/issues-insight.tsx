"use client";

import { CircleAlertIcon } from "lucide-react";

import { InsightCard } from "@/components/insights/insight-card";
import { SegmentBar, type Segment } from "@/components/insights/segment-bar";
import { useIssues } from "@/hooks/use-issues";

const PRIORITIES: { key: string; priority: number | null; label: string }[] = [
  { key: "p5", priority: 5, label: "P5" },
  { key: "p4", priority: 4, label: "P4" },
  { key: "p3", priority: 3, label: "P3" },
  { key: "p2", priority: 2, label: "P2" },
  { key: "p1", priority: 1, label: "P1" },
  { key: "none", priority: null, label: "None" },
];

export function IssuesInsight({ teamId }: { teamId: string }) {
  const unsolved = useIssues(teamId, "unsolved").data;
  const solved = useIssues(teamId, "solved").data;
  const segments: Segment[] = PRIORITIES.map(({ key, priority, label }) => {
    const matching = (unsolved ?? []).filter((issue) => issue.priority === priority);
    return {
      key,
      label,
      count: matching.length,
      color: `var(--priority-${key === "none" ? "none" : priority})`,
      items: matching.map((issue) => issue.title),
    };
  });

  return (
    <InsightCard
      icon={CircleAlertIcon}
      label="Issues"
      value={unsolved && `${unsolved.length}`}
      detail={unsolved && `unsolved · ${segments[0].count} at priority 5 · ${solved?.length ?? 0} solved`}
      chart={unsolved && <SegmentBar segments={segments.filter((s) => s.count > 0)} label="Unsolved Issues by priority" />}
    />
  );
}
