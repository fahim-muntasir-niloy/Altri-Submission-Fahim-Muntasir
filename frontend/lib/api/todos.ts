import { api } from "@/lib/api/client";
import type { UserRef } from "@/lib/api/teams";

export type Todo = {
  id: string;
  title: string;
  owner: UserRef;
  due_date: string;
  done_at: string | null;
  overdue: boolean;
  source_issue: { id: string; title: string } | null;
  created_at: string;
};
export type Completion = {
  week_start: string;
  due: number;
  done: number;
  rate_percent: number | null;
  meets_target: boolean | null;
};

export const listTodos = (teamId: string) => api<Todo[]>(`/teams/${teamId}/todos`);
export const getCompletion = (teamId: string) => api<Completion>(`/teams/${teamId}/todos/completion`);
/** The 13 Scorecard weeks, ending with the current (still open) week. */
export const getCompletionWeeks = (teamId: string) => api<Completion[]>(`/teams/${teamId}/todos/completion/weeks`);
export const setTodoDone = (teamId: string, todoId: string, done: boolean) =>
  api<Todo>(`/teams/${teamId}/todos/${todoId}`, { method: "PATCH", body: { done } });
