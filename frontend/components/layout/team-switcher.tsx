"use client";

import { UsersRoundIcon } from "lucide-react";
import { useRouter } from "next/navigation";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMe } from "@/hooks/use-auth";

export function TeamSwitcher({ teamId }: { teamId: string }) {
  const router = useRouter();
  const teams = useMe().data?.teams ?? [];
  const current = teams.find((team) => team.id === teamId);

  return (
    <Select value={teamId} onValueChange={(id: string | null) => id && router.push(`/teams/${id}`)}>
      <SelectTrigger aria-label="Team" className="gap-2 rounded-lg data-[size=default]:h-10 bg-background px-3 text-[15px] font-semibold">
        <UsersRoundIcon className="size-4 text-muted-foreground" aria-hidden="true" />
        <SelectValue>{() => current?.name ?? "Team"}</SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="start" className="min-w-48 p-1">
        {teams.map((team) => (
          <SelectItem key={team.id} value={team.id} className="py-2 text-sm">
            {team.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
