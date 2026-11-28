import { api, API_URL } from "@/lib/api/client";
import type { Role } from "@/lib/api/auth";
import type { MeasurableStatus } from "@/lib/api/scorecard";
import type { UserRef } from "@/lib/api/teams";
import type { Todo } from "@/lib/api/todos";

export type Section = "scorecard" | "ids" | "conclude";
export type AgendaItem = { section: Section; minutes: number };
export type Rating = { user_id: string; rating: number };
type IssueRef = { id: string; title: string };

/** Full meeting state; the socket sends it on connect and after every change. */
export type Meeting = {
  id: string;
  team_id: string;
  facilitator: UserRef;
  started_at: string;
  ended_at: string | null;
  section: Section | null;
  section_started_at: string | null;
  /** Set while the facilitator is ending the meeting and attendees are asked to rate. */
  wrapping_up_at: string | null;
  /** Server clock when this state was built; the timer measures from it, never the browser's clock. */
  server_now: string;
  agenda: AgendaItem[];
  attendees: (UserRef & { role: Role })[];
  ratings: Rating[];
  issues_solved: IssueRef[];
  todos_created: Todo[];
};

/** Recorded when the meeting ended; later edits don't change it. */
export type MeetingSummary = {
  meeting_id: string;
  started_at: string;
  ended_at: string;
  scorecard_week: string;
  measurables: { measurable_id: string; name: string; status: MeasurableStatus }[];
  issues_solved: IssueRef[];
  todos_created: { id: string; title: string; owner: UserRef; due_date: string }[];
  attendees: UserRef[];
  rating: number | null;
};

/** Messages on the meeting socket. Clients send nothing; writes go through REST. */
export type MeetingMessage = { type: "meeting"; meeting: Meeting } | { type: "invalidate"; keys: string[] };

const base = (teamId: string) => `/teams/${teamId}/meetings`;

export const startMeeting = (teamId: string) => api<Meeting>(base(teamId), { method: "POST" });
export const getActiveMeeting = (teamId: string) => api<Meeting>(`${base(teamId)}/active`);
export const getMeeting = (teamId: string, id: string) => api<Meeting>(`${base(teamId)}/${id}`);
export const joinMeeting = (teamId: string, id: string) =>
  api<Meeting>(`${base(teamId)}/${id}/attendees`, { method: "POST" });
export const setSection = (teamId: string, id: string, section: Section) =>
  api<Meeting>(`${base(teamId)}/${id}`, { method: "PATCH", body: { section } });
export const rateMeeting = (teamId: string, id: string, rating: number) =>
  api<Meeting>(`${base(teamId)}/${id}/ratings/me`, { method: "PUT", body: { rating } });
export const startWrapUp = (teamId: string, id: string) =>
  api<Meeting>(`${base(teamId)}/${id}/wrap-up`, { method: "POST" });
export const cancelWrapUp = (teamId: string, id: string) =>
  api<Meeting>(`${base(teamId)}/${id}/wrap-up`, { method: "DELETE" });
export const endMeeting = (teamId: string, id: string) => api<Meeting>(`${base(teamId)}/${id}/end`, { method: "POST" });
export const getMeetingSummary = (teamId: string, id: string) => api<MeetingSummary>(`${base(teamId)}/${id}/summary`);

/** The socket URL: same host as the API, ws(s) scheme, token in the query (browsers can't set WS headers). */
export function meetingSocketUrl(teamId: string, id: string, token: string): string {
  const url = new URL(`${base(teamId)}/${id}/ws`, API_URL);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.searchParams.set("token", token);
  return url.toString();
}
