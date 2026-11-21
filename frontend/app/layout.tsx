import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";

import { Providers } from "@/components/layout/providers";
import { cn } from "@/lib/utils";

import "./globals.css";

const instrumentSans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Team Meetings",
  description: "Scorecard, Rocks, To-Dos, Issues and the weekly Level 10 Meeting.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={cn("h-full antialiased", instrumentSans.variable)}>
      <body className="flex min-h-full flex-col font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
