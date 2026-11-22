"use client";

import { MountainIcon } from "lucide-react";

import { RockRow } from "@/components/rocks/rock-row";
import { SectionCard } from "@/components/shared/section-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useRocks } from "@/hooks/use-rocks";

export function RocksCard({ teamId }: { teamId: string }) {
  const { data, error } = useRocks(teamId);

  return (
    <SectionCard
      id="rocks"
      variant="flat"
      icon={MountainIcon}
      title="Rocks"
      meta={data && `${data.quarter} · select a Rock to see its Milestones`}
    >
      {error && <p className="text-sm text-error">{error.message}</p>}
      {!data && !error && <Skeleton className="h-40 w-full rounded-lg" />}
      {data?.rocks.length === 0 && (
        <p className="py-6 text-center text-sm text-muted-foreground">No Rocks this quarter.</p>
      )}
      <ul className="divide-y divide-border-soft border-y border-border-soft text-sm">
        {data?.rocks.map((rock) => (
          <RockRow key={rock.id} rock={rock} />
        ))}
      </ul>
    </SectionCard>
  );
}
