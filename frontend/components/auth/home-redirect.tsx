"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useMe, useSession } from "@/hooks/use-auth";

/** `/` has no page of its own: open the first team, or sign in. */
export function HomeRedirect() {
  const router = useRouter();
  const { ready, token } = useSession();
  const me = useMe();
  const firstTeam = me.data?.teams[0];

  useEffect(() => {
    if (ready && token === null) router.replace("/login");
    else if (firstTeam) router.replace(`/teams/${firstTeam.id}`);
  }, [ready, token, firstTeam, router]);

  if (me.data && !firstTeam) {
    return <p className="text-sm text-body">You aren&apos;t on any team yet.</p>;
  }
  return <p className="text-sm text-muted-foreground">{me.error ? me.error.message : "Loading…"}</p>;
}
