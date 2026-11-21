"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserIdentity } from "@/components/users/user-identity";
import { useMe, useSignIn, useUsers } from "@/hooks/use-auth";

export function SignInCard() {
  const users = useUsers();
  const me = useMe();
  const signIn = useSignIn();
  const [picked, setPicked] = useState<string | null>(null);

  // Already signed in: start from the current user, so switching is one change away.
  const selectedId = picked ?? me.data?.user.id ?? null;
  const selected = users.data?.find((user) => user.id === selectedId) ?? null;
  const error = users.error ?? signIn.error;

  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-card sm:p-8">
      <span className="inline-block rounded-lg bg-label px-2.5 py-1 text-[13px] font-semibold text-primary">
        Demo sign-in
      </span>
      <h1 className="mt-3 text-[32px] leading-[1.15] font-semibold tracking-[-0.8px] text-balance">Sign in</h1>
      <p className="mt-2 text-base text-body">Pick a team member to continue as. Your role decides what you can change.</p>

      <form
        className="mt-6 grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (selectedId) signIn.mutate(selectedId);
        }}
      >
        <div className="grid gap-2">
          <Label htmlFor="user-picker" className="text-[13px] font-semibold text-foreground">
            Continue as
          </Label>
          <Select value={selectedId} onValueChange={setPicked} disabled={!users.data}>
            <SelectTrigger
              id="user-picker"
              className="w-full rounded-lg bg-background px-3 text-[15px] data-[size=default]:h-14 dark:bg-background"
            >
              <SelectValue>
                {() =>
                  selected ? (
                    <UserIdentity user={selected} inline />
                  ) : (
                    <span className="text-muted-foreground">{users.isPending ? "Loading users…" : "Choose a user"}</span>
                  )
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} className="rounded-xl p-1 shadow-card">
              {users.data?.map((user) => (
                <SelectItem key={user.id} value={user.id} className="rounded-lg py-2 pr-9 pl-2">
                  <UserIdentity user={user} />
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-error-bg px-3 py-2 text-[13px] font-medium text-error">
            ✕ {error.message}
          </p>
        )}

        <Button
          type="submit"
          disabled={!selectedId || signIn.isPending}
          className="h-12 w-full rounded-xl text-[15px] font-semibold hover:bg-primary-press"
        >
          {signIn.isPending ? "Signing in…" : "Continue"}
        </Button>
      </form>
    </div>
  );
}
