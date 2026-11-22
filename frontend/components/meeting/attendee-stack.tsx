import { UsersRoundIcon } from "lucide-react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { UserAvatar } from "@/components/users/user-identity";
import type { Meeting } from "@/lib/api/meetings";
import { cn } from "@/lib/utils";
import { roleLabel } from "@/lib/utils/format";

const SHOWN = 6;

/** Who is in the meeting: overlapping avatars (names on hover), the facilitator ringed. */
export function AttendeeStack({ meeting }: { meeting: Meeting }) {
  const shown = meeting.attendees.slice(0, SHOWN);
  const hidden = meeting.attendees.length - shown.length;

  return (
    <div className="flex items-center gap-3">
      <div className="flex -space-x-2">
        {shown.map((user) => {
          const facilitator = user.id === meeting.facilitator.id;
          return (
            <Tooltip key={user.id}>
              <TooltipTrigger render={<span />} className="rounded-full">
                <UserAvatar
                  name={user.name}
                  className={cn("size-9 ring-2 ring-background", facilitator && "ring-primary")}
                />
              </TooltipTrigger>
              <TooltipContent>
                {user.name} · {facilitator ? "Facilitator" : roleLabel(user.role)}
              </TooltipContent>
            </Tooltip>
          );
        })}
        {hidden > 0 && (
          <span className="grid size-9 place-items-center rounded-full bg-muted text-xs font-semibold ring-2 ring-background">
            +{hidden}
          </span>
        )}
      </div>
      <span className="flex items-center gap-1.5 text-sm text-body tabular-nums">
        <UsersRoundIcon className="size-4 text-muted-foreground" aria-hidden="true" />
        {meeting.attendees.length} attending
      </span>
    </div>
  );
}
