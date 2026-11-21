"use client";

import { useQuery } from "@tanstack/react-query";

import { teamKey, useTeamMutation } from "@/hooks/use-team";
import { clearScore, getScorecard, makeItAnIssue, setScore } from "@/lib/api/scorecard";

type CellRef = { measurableId: string; week: string };

export function useScorecard(teamId: string) {
  return useQuery({ queryKey: [...teamKey(teamId), "scorecard"], queryFn: () => getScorecard(teamId) });
}

export function useSetScore(teamId: string) {
  return useTeamMutation(teamId, ({ measurableId, week, value }: CellRef & { value: number }) =>
    setScore(teamId, measurableId, week, value),
  );
}

export function useClearScore(teamId: string) {
  return useTeamMutation(teamId, ({ measurableId, week }: CellRef) => clearScore(teamId, measurableId, week));
}

export function useMakeItAnIssue(teamId: string) {
  return useTeamMutation(teamId, ({ measurableId, week }: CellRef) => makeItAnIssue(teamId, measurableId, week));
}
