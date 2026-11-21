"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getTeam, listMembers } from "@/lib/api/teams";

/** Every query for a team starts with this key, so one invalidation refreshes the whole page. */
export const teamKey = (teamId: string) => ["teams", teamId] as const;

export function useTeam(teamId: string) {
  return useQuery({ queryKey: [...teamKey(teamId), "team"], queryFn: () => getTeam(teamId) });
}

export function useMembers(teamId: string) {
  return useQuery({ queryKey: [...teamKey(teamId), "members"], queryFn: () => listMembers(teamId) });
}

/**
 * A write to a team. On success the team's queries refetch: one write can change several
 * lists (solving an Issue moves it between tabs, a score changes a status), and the API is
 * the only place those rules live. Failures show the API's message as a toast.
 */
export function useTeamMutation<TVariables, TResult>(
  teamId: string,
  mutationFn: (variables: TVariables) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKey(teamId) }),
    onError: (error) => toast.error(error.message),
  });
}
