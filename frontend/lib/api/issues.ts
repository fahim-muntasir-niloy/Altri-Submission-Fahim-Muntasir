import { api } from "@/lib/api/client";
import type { UserRef } from "@/lib/api/teams";
import type { Todo } from "@/lib/api/todos";

export type IssueSource = { measurable_id: string; measurable_name: string; week_start: string };
export type Issue = {
  id: string;
  title: string;
  owner: UserRef;
  priority: number | null;
  created_at: string;
  solved_at: string | null;
  resolution_note: string | null;
  source: IssueSource | null;
};
export type IssueStatus = "unsolved" | "solved";

const issuesPath = (teamId: string) => `/teams/${teamId}/issues`;

export const listIssues = (teamId: string, status: IssueStatus) =>
  api<Issue[]>(`${issuesPath(teamId)}?status=${status}`);

export const createIssue = (teamId: string, body: { title: string; priority: number | null }) =>
  api<Issue>(issuesPath(teamId), { method: "POST", body });

export const setIssuePriority = (teamId: string, issueId: string, priority: number | null) =>
  api<Issue>(`${issuesPath(teamId)}/${issueId}`, { method: "PATCH", body: { priority } });

export const solveIssue = (teamId: string, issueId: string, resolutionNote: string) =>
  api<Issue>(`${issuesPath(teamId)}/${issueId}/solve`, {
    method: "POST",
    body: { resolution_note: resolutionNote },
  });

export const addIssueTodo = (teamId: string, issueId: string, body: { title: string; owner_id: string }) =>
  api<Todo>(`${issuesPath(teamId)}/${issueId}/todos`, { method: "POST", body });
