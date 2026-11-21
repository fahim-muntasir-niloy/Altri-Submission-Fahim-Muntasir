"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { Brand } from "@/components/layout/brand";
import { TeamSwitcher } from "@/components/layout/team-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { useSession } from "@/hooks/use-auth";

/** Signed-in pages: 72px header (DESIGN.md nav) over the page. Sends you to sign-in without a session. */
export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { teamId } = useParams<{ teamId: string }>();
  const { ready, token } = useSession();
  // Everything below depends on the token in localStorage, which the server and the
  // hydration pass can't see. Rendering it only once the browser has read the token
  // keeps the server HTML and the first client render identical.
  const signedIn = ready && token !== null;

  useEffect(() => {
    if (ready && token === null) router.replace("/login");
  }, [ready, token, router]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-[1240px] items-center gap-3 px-4 sm:gap-4">
          <Link href="/" className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
            <Brand compact />
          </Link>
          {signedIn && <TeamSwitcher teamId={teamId} />}
          <div className="flex-1" />
          <ThemeToggle />
          {signedIn && <UserMenu />}
        </div>
      </header>
      <div className="flex-1 bg-linear-to-b from-secondary to-background to-[320px]">{signedIn && children}</div>
    </>
  );
}
