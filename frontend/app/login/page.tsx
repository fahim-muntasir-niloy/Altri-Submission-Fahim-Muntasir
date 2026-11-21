import type { Metadata } from "next";

import { SignInCard } from "@/components/auth/sign-in-card";
import { Brand } from "@/components/layout/brand";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export const metadata: Metadata = { title: "Sign in · Team Meetings" };

export default function LoginPage() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center bg-linear-to-b from-secondary to-background to-[320px] px-4 py-12">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="grid w-full max-w-[440px] gap-8">
        <div className="justify-self-center">
          <Brand />
        </div>
        <SignInCard />
        <p className="text-center text-[13px] text-muted-foreground">
          No passwords in this demo: every seeded user can sign in.
        </p>
      </div>
    </main>
  );
}
