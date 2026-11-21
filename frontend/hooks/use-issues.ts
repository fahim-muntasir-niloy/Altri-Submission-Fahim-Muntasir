"use client";

import { useQuery } from "@tanstack/react-query";

import { teamKey, useTeamMutation } from "@/hooks/use-team";
import {
  addIssueTodo,
  createIssue,
  listIssues,
  setIssuePriority,
  solveIssue,
  type IssueStatus,
} from "@/lib/api/issues";

export function useIssues(teamId: string, status: IssueStatus) {
  return useQuery({
    queryKey: [...teamKey(teamId), "issues", status],
    queryFn: () => listIssues(teamId, status),
  });
}

export function useCreateIssue(teamId: string) {
  return useTeamMutation(teamId, (body: { title: string; priority: number | null }) => createIssue(teamId, body));
}

export function useSetIssuePriority(teamId: string) {
  return useTeamMutation(teamId, ({ issueId, priority }: { issueId: string; priority: number | null }) =>
    setIssuePriority(teamId, issueId, priority),
  );
}

export function useSolveIssue(teamId: string) {
  return useTeamMutation(teamId, ({ issueId, note }: { issueId: string; note: string }) =>
    solveIssue(teamId, issueId, note),
  );
}

export function useAddIssueTodo(teamId: string) {
  return useTeamMutation(teamId, ({ issueId, title, ownerId }: { issueId: string; title: string; ownerId: string }) =>
    addIssueTodo(teamId, issueId, { title, owner_id: ownerId }),
  );
}
