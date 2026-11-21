import { CheckIcon, CircleCheckBigIcon, XIcon, type LucideIcon } from "lucide-react";

import { StatusBadge, type Tone } from "@/components/shared/status-badge";
import type { RockStatus } from "@/lib/api/rocks";

const ROCK_STATUS: Record<RockStatus, { tone: Tone; icon: LucideIcon; label: string }> = {
  on_track: { tone: "ok", icon: CheckIcon, label: "On track" },
  off_track: { tone: "error", icon: XIcon, label: "Off track" },
  complete: { tone: "ok", icon: CircleCheckBigIcon, label: "Complete" },
};

export function RockStatusBadge({ status }: { status: RockStatus }) {
  const { tone, icon, label } = ROCK_STATUS[status];
  return (
    <StatusBadge tone={tone} icon={icon}>
      {label}
    </StatusBadge>
  );
}
