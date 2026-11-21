import { api } from "@/lib/api/client";
import type { Issue } from "@/lib/api/issues";
import type { UserRef } from "@/lib/api/teams";

export type MeasurableStatus = "on_track" | "off_track" | "pending";
export type GoalType = "at_least" | "at_most" | "exactly" | "between";

export type Goal = { type: GoalType; value: number | null; min: number | null; max: number | null };
export type Cell = { week_start: string; value: number | null; status: MeasurableStatus };
export type Measurable = { id: string; name: string; unit: string; owner: UserRef; goal: Goal; cells: Cell[] };
export type Scorecard = {
  current_week: string;
  last_closed_week: string;
  weeks: string[];
  measurables: Measurable[];
};

const scorePath = (teamId: string, measurableId: string, week: string) =>
  `/teams/${teamId}/measurables/${measurableId}/scores/${week}`;

export const getScorecard = (teamId: string) => api<Scorecard>(`/teams/${teamId}/scorecard`);

export const setScore = (teamId: string, measurableId: string, week: string, value: number) =>
  api<Cell>(scorePath(teamId, measurableId, week), { method: "PUT", body: { value } });

export const clearScore = (teamId: string, measurableId: string, week: string) =>
  api<Cell>(scorePath(teamId, measurableId, week), { method: "DELETE" });

/** Returns the new Issue, or the unsolved one already open for this cell. */
export const makeItAnIssue = (teamId: string, measurableId: string, week: string) =>
  api<Issue>(`/teams/${teamId}/measurables/${measurableId}/weeks/${week}/issue`, { method: "POST" });
