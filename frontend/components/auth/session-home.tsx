"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { UserIdentity } from "@/components/users/user-identity";
import { useMe, useSession, useSignOut } from "@/hooks/use-auth";

/** Temporary landing screen after sign-in; the Team page replaces it. */
export function SessionHome() {
  const router = useRouter();
  const { ready, token } = useSession();
  const me = useMe();
  const signOut = useSignOut();

  useEffect(() => {
    if (ready && token === null) router.replace("/login");
  }, [ready, token, router]);

  if (!me.data) return <p className="text-[13px] text-muted-foreground">{me.error ? me.error.message : "Loading…"}</p>;

  return (
    <div className="grid gap-6 rounded-xl border border-border bg-card p-6 shadow-card sm:p-8">
      <UserIdentity user={me.data.user} />
      <div>
        <h2 className="text-xl font-semibold">Your teams</h2>
        <ul className="mt-2 grid gap-1 text-base text-body">
          {me.data.teams.map((team) => (
            <li key={team.id}>{team.name}</li>
          ))}
        </ul>
      </div>
      <Button variant="destructive" onClick={signOut} className="h-10 justify-self-start rounded-lg px-4 text-[15px] font-semibold">
        Sign out
      </Button>
    </div>
  );
}
