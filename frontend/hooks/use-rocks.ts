"use client";

import { useQuery } from "@tanstack/react-query";

import { teamKey } from "@/hooks/use-team";
import { getRocks } from "@/lib/api/rocks";

export function useRocks(teamId: string) {
  return useQuery({ queryKey: [...teamKey(teamId), "rocks"], queryFn: () => getRocks(teamId) });
}
