"use client";

import { useQuery } from "@tanstack/react-query";

import { teamKey, useTeamMutation } from "@/hooks/use-team";
import { getCompletion, getCompletionWeeks, listTodos, setTodoDone } from "@/lib/api/todos";

export function useTodos(teamId: string) {
  return useQuery({ queryKey: [...teamKey(teamId), "todos"], queryFn: () => listTodos(teamId) });
}

export function useCompletion(teamId: string) {
  return useQuery({ queryKey: [...teamKey(teamId), "todos", "completion"], queryFn: () => getCompletion(teamId) });
}

export function useCompletionWeeks(teamId: string) {
  return useQuery({
    queryKey: [...teamKey(teamId), "todos", "completion", "weeks"],
    queryFn: () => getCompletionWeeks(teamId),
  });
}

export function useSetTodoDone(teamId: string) {
  return useTeamMutation(teamId, ({ todoId, done }: { todoId: string; done: boolean }) =>
    setTodoDone(teamId, todoId, done),
  );
}
