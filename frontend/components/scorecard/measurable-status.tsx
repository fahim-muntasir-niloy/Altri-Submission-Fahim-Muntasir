import { CheckIcon, CircleDashedIcon, XIcon, type LucideIcon } from "lucide-react";

import { StatusBadge, type Tone } from "@/components/shared/status-badge";
import type { MeasurableStatus } from "@/lib/api/scorecard";

export const MEASURABLE_STATUS: Record<MeasurableStatus, { tone: Tone; icon: LucideIcon; label: string }> = {
  on_track: { tone: "ok", icon: CheckIcon, label: "On track" },
  off_track: { tone: "error", icon: XIcon, label: "Off track" },
  pending: { tone: "neutral", icon: CircleDashedIcon, label: "Pending" },
};

export function MeasurableStatusBadge({ status }: { status: MeasurableStatus }) {
  const { tone, icon, label } = MEASURABLE_STATUS[status];
  return (
    <StatusBadge tone={tone} icon={icon}>
      {label}
    </StatusBadge>
  );
}
