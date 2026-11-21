"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";

import { getMe, listUsers, login } from "@/lib/api/auth";
import { getToken, setToken, subscribeToken } from "@/lib/api/session";

const noopSubscribe = () => () => {};

/**
 * The stored token, plus whether it has been read yet. The server render and the
 * hydration pass both see `ready: false`, so nothing redirects before the browser
 * has checked localStorage.
 */
export function useSession(): { ready: boolean; token: string | null } {
  const ready = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const token = useSyncExternalStore(subscribeToken, getToken, () => null);
  return { ready, token };
}

export function useUsers() {
  return useQuery({ queryKey: ["users"], queryFn: listUsers, staleTime: Infinity });
}

export function useMe() {
  const { token } = useSession();
  return useQuery({ queryKey: ["me"], queryFn: getMe, enabled: token !== null });
}

export function useSignIn() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: login,
    onSuccess: ({ token }) => {
      // Nothing cached for the previous user may show up for the next one.
      queryClient.clear();
      setToken(token);
      router.push("/");
    },
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return () => {
    setToken(null);
    queryClient.clear();
    router.push("/login");
  };
}

/** Observers can read but never write. Hiding controls is UX only; the API enforces it. */
export function useCanWrite(): boolean {
  const me = useMe();
  return me.data !== undefined && me.data.user.role !== "observer";
}
