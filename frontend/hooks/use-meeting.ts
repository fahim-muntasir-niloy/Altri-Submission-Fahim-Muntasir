"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { teamKey } from "@/hooks/use-team";
import { ApiError } from "@/lib/api/client";
import {
  cancelWrapUp,
  endMeeting,
  getActiveMeeting,
  getMeeting,
  getMeetingSummary,
  joinMeeting,
  rateMeeting,
  setSection,
  startMeeting,
  startWrapUp,
  type Meeting,
  type Section,
} from "@/lib/api/meetings";

/**
 * A meeting state plus when this browser received it, on its monotonic clock. The timer
 * adds the time since `receivedAt` to the server's own elapsed time, so it never reads the
 * browser's wall clock (which may be wrong).
 */
export type ReceivedMeeting = { meeting: Meeting; receivedAt: number };

export const meetingKey = (teamId: string, meetingId: string) => [...teamKey(teamId), "meetings", meetingId] as const;
const activeKey = (teamId: string) => [...teamKey(teamId), "meetings", "active"] as const;

export function received(meeting: Meeting): ReceivedMeeting {
  return { meeting, receivedAt: performance.now() };
}

/**
 * Puts a fresh state in the cache (from a mutation or the socket). An ended meeting also
 * clears the team's "running meeting", so the sidebar's Live badge goes in every browser.
 */
export function storeMeeting(queryClient: QueryClient, teamId: string, meeting: Meeting): void {
  queryClient.setQueryData(meetingKey(teamId, meeting.id), received(meeting));
  if (meeting.ended_at) void queryClient.invalidateQueries({ queryKey: activeKey(teamId) });
}

/** The team's running meeting, or null. Polled: pages without a socket still notice a new meeting. */
export function useActiveMeeting(teamId: string) {
  return useQuery({
    queryKey: activeKey(teamId),
    queryFn: async () => {
      try {
        return await getActiveMeeting(teamId);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    refetchInterval: 15_000,
  });
}

export function useMeeting(teamId: string, meetingId: string) {
  return useQuery({
    queryKey: meetingKey(teamId, meetingId),
    queryFn: async () => received(await getMeeting(teamId, meetingId)),
  });
}

export function useMeetingSummary(teamId: string, meetingId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...meetingKey(teamId, meetingId), "summary"],
    queryFn: () => getMeetingSummary(teamId, meetingId),
    enabled,
    // A summary is a snapshot; it never changes once written.
    staleTime: Infinity,
  });
}

/** A meeting write: the returned state goes straight into the cache; errors become toasts. */
function useMeetingMutation<TVariables>(teamId: string, mutationFn: (variables: TVariables) => Promise<Meeting>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (meeting) => {
      storeMeeting(queryClient, teamId, meeting);
      return queryClient.invalidateQueries({ queryKey: activeKey(teamId) });
    },
    onError: (error) => toast.error(error.message),
  });
}

export function useStartMeeting(teamId: string) {
  return useMeetingMutation(teamId, () => startMeeting(teamId));
}

export function useJoinMeeting(teamId: string) {
  return useMeetingMutation(teamId, (meetingId: string) => joinMeeting(teamId, meetingId));
}

export function useSetSection(teamId: string, meetingId: string) {
  return useMeetingMutation(teamId, (section: Section) => setSection(teamId, meetingId, section));
}

export function useRateMeeting(teamId: string, meetingId: string) {
  return useMeetingMutation(teamId, (rating: number) => rateMeeting(teamId, meetingId, rating));
}

/** Start (true) or cancel (false) the wrap-up, where attendees are asked to rate before the end. */
export function useWrapUp(teamId: string, meetingId: string) {
  return useMeetingMutation(teamId, (wrapping: boolean) =>
    wrapping ? startWrapUp(teamId, meetingId) : cancelWrapUp(teamId, meetingId),
  );
}

export function useEndMeeting(teamId: string, meetingId: string) {
  return useMeetingMutation(teamId, () => endMeeting(teamId, meetingId));
}
