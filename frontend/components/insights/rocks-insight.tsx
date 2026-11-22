"use client";

import { MountainIcon } from "lucide-react";

import { InsightCard } from "@/components/insights/insight-card";
import { SegmentBar, type Segment } from "@/components/insights/segment-bar";
import { teamPageHref } from "@/components/team/team-pages";
import { useRocks } from "@/hooks/use-rocks";
import type { RockStatus } from "@/lib/api/rocks";

const STATUSES: { status: RockStatus; label: string; color: string }[] = [
  { status: "complete", label: "Complete", color: "var(--ok)" },
  { status: "on_track", label: "On track", color: "color-mix(in oklch, var(--ok) 55%, var(--card))" },
  { status: "off_track", label: "Off track", color: "var(--error)" },
];

export function RocksInsight({ teamId, className }: { teamId: string; className?: string }) {
  const { data } = useRocks(teamId);
  const rocks = data?.rocks ?? [];
  const segments: Segment[] = STATUSES.map(({ status, label, color }) => {
    const matching = rocks.filter((rock) => rock.status === status);
    return { key: status, label, color, count: matching.length, items: matching.map((rock) => rock.title) };
  });
  const offTrack = rocks.filter((rock) => rock.status === "off_track").length;

  return (
    <InsightCard
      href={teamPageHref(teamId, "rocks")}
      className={className}
      icon={MountainIcon}
      label="Rocks"
      value={data && `${rocks.length - offTrack} of ${rocks.length}`}
      detail={data && `on track or complete · ${data.quarter}`}
      chart={data && <SegmentBar segments={segments} label="Rocks by status" />}
    />
  );
}
