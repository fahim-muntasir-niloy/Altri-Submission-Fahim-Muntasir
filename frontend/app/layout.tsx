import type { Metadata } from "next";
import { Gabarito, Google_Sans_Code, Sen } from "next/font/google";

import { Providers } from "@/components/layout/providers";
import { cn } from "@/lib/utils";

import "./globals.css";

const sen = Sen({ subsets: ["latin"], variable: "--font-sen" });
const gabarito = Gabarito({ subsets: ["latin"], variable: "--font-gabarito" });
// Variable font with the MONO axis, so numbers get fixed-width digits (switched on in globals.css).
// next/font has no metrics to build a size-matched fallback for this font, so it falls back plainly.
const googleSansCode = Google_Sans_Code({
  subsets: ["latin"],
  variable: "--font-google-sans-code",
  axes: ["MONO"],
  adjustFontFallback: false,
  fallback: ["ui-monospace", "monospace"],
});

export const metadata: Metadata = {
  title: "Team Meetings",
  description: "Scorecard, Rocks, To-Dos, Issues and the weekly Level 10 Meeting.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // next-themes sets the theme class on <html> before hydration, hence suppressHydrationWarning.
    <html lang="en" className={cn("h-full antialiased", sen.variable, gabarito.variable, googleSansCode.variable)} suppressHydrationWarning>
      <body className="flex min-h-full flex-col font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
