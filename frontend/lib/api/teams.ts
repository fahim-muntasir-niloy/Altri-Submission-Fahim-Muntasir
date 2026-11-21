import type { Role, Team } from "@/lib/api/auth";
import { api } from "@/lib/api/client";

export type UserRef = { id: string; name: string };
export type Member = UserRef & { role: Role; can_own: boolean };

export const getTeam = (teamId: string) => api<Team>(`/teams/${teamId}`);
export const listMembers = (teamId: string) => api<Member[]>(`/teams/${teamId}/members`);
