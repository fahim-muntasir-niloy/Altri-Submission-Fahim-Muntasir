"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { storeMeeting } from "@/hooks/use-meeting";
import { teamKey } from "@/hooks/use-team";
import { meetingSocketUrl, type MeetingMessage } from "@/lib/api/meetings";
import { getToken, setToken } from "@/lib/api/session";

export type SocketStatus = "connecting" | "live" | "reconnecting" | "denied";

const MAX_DELAY_MS = 10_000;

/**
 * Keeps one meeting live: every state the server sends goes into the query cache, and
 * "invalidate" messages refetch the team data a teammate changed (scores, Issues, To-Dos).
 * Reconnects with backoff; the server sends the full state on every connect, so nothing
 * else is needed to catch up.
 */
export function useMeetingSocket(teamId: string, meetingId: string): SocketStatus {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [status, setStatus] = useState<SocketStatus>("connecting");

  useEffect(() => {
    let socket: WebSocket | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let attempt = 0;
    let stopped = false;

    const connect = () => {
      const token = getToken();
      if (!token) return;
      socket = new WebSocket(meetingSocketUrl(teamId, meetingId, token));

      socket.onopen = () => {
        attempt = 0;
        setStatus("live");
      };
      socket.onmessage = (event: MessageEvent<string>) => {
        const message = JSON.parse(event.data) as MeetingMessage;
        if (message.type === "meeting") {
          storeMeeting(queryClient, teamId, message.meeting);
        } else {
          for (const key of message.keys) void queryClient.invalidateQueries({ queryKey: [...teamKey(teamId), key] });
        }
      };
      socket.onclose = (event) => {
        if (stopped) return;
        // 4401: the token is no good; 4403/4404: no access to this team or meeting. Retrying won't help.
        if (event.code === 4401) {
          setToken(null);
          router.replace("/login");
          return;
        }
        if (event.code === 4403 || event.code === 4404) {
          setStatus("denied");
          return;
        }
        setStatus("reconnecting");
        const delay = Math.min(1000 * 2 ** attempt, MAX_DELAY_MS);
        attempt += 1;
        retry = setTimeout(connect, delay);
      };
    };

    connect();
    return () => {
      stopped = true;
      clearTimeout(retry);
      socket?.close();
    };
  }, [teamId, meetingId, queryClient, router]);

  return status;
}
