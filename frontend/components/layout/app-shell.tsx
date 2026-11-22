"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { Brand } from "@/components/layout/brand";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useSession } from "@/hooks/use-auth";

/** Signed-in pages: the app sidebar beside a sticky top bar and the page. Sends you to sign-in without a session. */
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
    <SidebarProvider>
      {signedIn && <AppSidebar teamId={teamId} />}
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background/95 px-3 backdrop-blur md:rounded-t-xl sm:px-4">
          {signedIn && (
            <>
              <SidebarTrigger aria-label="Toggle sidebar" className="size-9" />
              <Separator orientation="vertical" className="mx-1 h-5 self-center" />
            </>
          )}
          <Link href="/" className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
            <Brand />
          </Link>
          <div className="flex-1" />
          <ThemeToggle />
        </header>
        {signedIn && children}
      </SidebarInset>
    </SidebarProvider>
  );
}
