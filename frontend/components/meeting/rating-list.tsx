import { CircleDashedIcon } from "lucide-react";

import { UserAvatar } from "@/components/users/user-identity";
import type { Meeting } from "@/lib/api/meetings";

/** Who can rate and who has: attending Admins and Team Members with their score or "Not yet". */
export function RatingList({ meeting }: { meeting: Meeting }) {
  const raters = meeting.attendees.filter((user) => user.role !== "observer");
  return (
    <ul className="grid gap-2 sm:grid-cols-2" aria-label="Ratings">
      {raters.map((user) => {
        const rating = meeting.ratings.find((entry) => entry.user_id === user.id)?.rating;
        return (
          <li key={user.id} className="flex items-center gap-2.5">
            <UserAvatar name={user.name} className="size-8" />
            <span className="truncate">{user.name}</span>
            {rating === undefined ? (
              <span className="ml-auto flex items-center gap-1 text-[13px] text-muted-foreground">
                <CircleDashedIcon className="size-3.5" aria-hidden="true" />
                Not yet
              </span>
            ) : (
              <span className="ml-auto font-heading text-lg font-semibold tabular-nums">{rating}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
