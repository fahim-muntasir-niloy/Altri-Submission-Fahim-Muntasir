import { ChartColumnIcon, CircleAlertIcon, FlagIcon, type LucideIcon } from "lucide-react";

import type { Section } from "@/lib/api/meetings";

export const SECTION_INFO: Record<Section, { title: string; icon: LucideIcon; purpose: string }> = {
  scorecard: {
    title: "Scorecard",
    icon: ChartColumnIcon,
    purpose: "Review last week's numbers; make off-track ones Issues.",
  },
  ids: { title: "IDS", icon: CircleAlertIcon, purpose: "Identify, discuss, solve: work the Issues in order." },
  conclude: { title: "Conclude", icon: FlagIcon, purpose: "Recap the new To-Dos and rate the meeting." },
};
