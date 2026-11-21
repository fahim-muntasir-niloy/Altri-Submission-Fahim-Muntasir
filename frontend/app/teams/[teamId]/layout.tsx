import { Suspense } from "react";

import { AppShell } from "@/components/layout/app-shell";

// The shell reads the team id from the URL on the client, so it sits under Suspense
// (Cache Components prerenders everything outside a boundary).
export default function TeamLayout({ children }: LayoutProps<"/teams/[teamId]">) {
  return (
    <Suspense>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
