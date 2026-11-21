import { ChevronRightIcon, FlagIcon, UserRoundIcon } from "lucide-react";

import { MilestoneList } from "@/components/rocks/milestone-list";
import { RockStatusBadge } from "@/components/rocks/rock-status";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Progress } from "@/components/ui/progress";
import type { Rock } from "@/lib/api/rocks";

export function RockRow({ rock }: { rock: Rock }) {
  const done = rock.milestones.filter((milestone) => milestone.done).length;

  return (
    <Collapsible render={<li />}>
      <CollapsibleTrigger className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/40 md:grid-cols-[minmax(0,1fr)_8rem_12rem_auto]">
        <span className="min-w-0">
          <span className="block font-heading font-semibold">{rock.title}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 text-[13px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <UserRoundIcon className="size-3.5" aria-hidden="true" />
              {rock.owner.name}
            </span>
            <span className="flex items-center gap-1 tabular-nums">
              <FlagIcon className="size-3.5" aria-hidden="true" />
              {rock.milestones.length ? `${done} of ${rock.milestones.length} Milestones` : "No Milestones"}
            </span>
          </span>
        </span>
        <ChevronRightIcon
          className="size-4 text-muted-foreground transition-transform group-data-panel-open:rotate-90 md:order-last"
          aria-hidden="true"
        />
        <span>
          <RockStatusBadge status={rock.status} />
        </span>
        <Progress value={rock.progress_percent} aria-label={`${rock.title} progress`} className="flex-nowrap items-center">
          <span className="order-last w-12 text-right font-mono text-sm font-semibold tabular-nums">
            {rock.progress_percent}%
          </span>
        </Progress>
      </CollapsibleTrigger>
      <CollapsibleContent className="text-sm">
        <MilestoneList milestones={rock.milestones} />
      </CollapsibleContent>
    </Collapsible>
  );
}
