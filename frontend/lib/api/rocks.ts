import { api } from "@/lib/api/client";
import type { UserRef } from "@/lib/api/teams";

export type RockStatus = "on_track" | "off_track" | "complete";
export type Milestone = { id: string; title: string; due_date: string; done: boolean; past_due: boolean };
export type Rock = {
  id: string;
  title: string;
  owner: UserRef;
  status: RockStatus;
  progress_percent: number;
  milestones: Milestone[];
};
export type Rocks = { quarter: string; rocks: Rock[] };

export const getRocks = (teamId: string) => api<Rocks>(`/teams/${teamId}/rocks`);
