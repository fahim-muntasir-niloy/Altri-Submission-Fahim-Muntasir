"use client";

import { CircleAlertIcon, CircleCheckIcon, CircleDotIcon } from "lucide-react";

import { IssueForm } from "@/components/issues/issue-form";
import { IssuesByPriority } from "@/components/issues/issues-by-priority";
import { IssueRow } from "@/components/issues/issue-row";
import { SolvedIssueRow } from "@/components/issues/solved-issue-row";
import { SectionCard } from "@/components/shared/section-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCanWrite } from "@/hooks/use-auth";
import { useIssues } from "@/hooks/use-issues";

const LIST = "divide-y divide-border-soft";
// Active tab in the brand colour so the open list is obvious at a glance.
const TAB =
  "h-full gap-1.5 px-3 text-[13px] data-active:bg-primary data-active:text-primary-foreground dark:data-active:border-transparent dark:data-active:bg-primary dark:data-active:text-primary-foreground";

export function IssuesCard({ teamId }: { teamId: string }) {
  const canWrite = useCanWrite();
  const unsolved = useIssues(teamId, "unsolved");
  const solved = useIssues(teamId, "solved");

  return (
    <SectionCard icon={CircleAlertIcon} title="Issues" meta="Unsolved Issues in order: priority, then oldest first">
      <Tabs defaultValue="unsolved" className="gap-4">
        <TabsList className="h-10 w-fit gap-1 bg-muted p-1">
          <TabsTrigger value="unsolved" className={TAB}>
            <CircleDotIcon />
            Unsolved{unsolved.data && ` · ${unsolved.data.length}`}
          </TabsTrigger>
          <TabsTrigger value="solved" className={TAB}>
            <CircleCheckIcon />
            Solved{solved.data && ` · ${solved.data.length}`}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="unsolved" className="grid gap-2 text-sm">
          {unsolved.data && unsolved.data.length > 0 && <IssuesByPriority issues={unsolved.data} />}
          {canWrite && <IssueForm teamId={teamId} />}
          {unsolved.error && <p className="text-error">{unsolved.error.message}</p>}
          {!unsolved.data && !unsolved.error && <Skeleton className="h-40 w-full rounded-lg" />}
          {unsolved.data?.length === 0 && <p className="py-6 text-center text-muted-foreground">No unsolved Issues.</p>}
          <ul className={LIST}>
            {unsolved.data?.map((issue) => (
              <IssueRow key={issue.id} teamId={teamId} issue={issue} />
            ))}
          </ul>
        </TabsContent>
        <TabsContent value="solved" className="text-sm">
          {solved.data?.length === 0 && <p className="py-6 text-center text-muted-foreground">Nothing solved yet.</p>}
          <ul className={LIST}>
            {solved.data?.map((issue) => (
              <SolvedIssueRow key={issue.id} issue={issue} />
            ))}
          </ul>
        </TabsContent>
      </Tabs>
    </SectionCard>
  );
}
