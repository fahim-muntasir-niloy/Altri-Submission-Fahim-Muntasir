"use client";

import { CircleDashedIcon, StarIcon } from "lucide-react";

import { SectionCard } from "@/components/shared/section-card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { UserAvatar } from "@/components/users/user-identity";
import { useMe } from "@/hooks/use-auth";
import { useRateMeeting } from "@/hooks/use-meeting";
import type { Meeting } from "@/lib/api/meetings";

const SCORES = Array.from({ length: 10 }, (_, index) => index + 1);

/**
 * Conclude's ratings: your own 1–10 (attending Admins and Team Members, changeable until
 * the end) and who has rated so far. The meeting's rating itself comes from the summary.
 */
export function RatingPanel({ teamId, meeting }: { teamId: string; meeting: Meeting }) {
  const me = useMe().data?.user;
  const rate = useRateMeeting(teamId, meeting.id);
  const raters = meeting.attendees.filter((user) => user.role !== "observer");
  const canRate = me !== undefined && raters.some((user) => user.id === me.id);
  const mine = meeting.ratings.find((rating) => rating.user_id === me?.id)?.rating;

  return (
    <SectionCard icon={StarIcon} title="Rate this meeting" meta={`${meeting.ratings.length} of ${raters.length} rated`}>
      <div className="grid gap-5">
        {canRate ? (
          <div className="grid gap-2">
            <p className="text-body">Your rating, 1 (poor) to 10 (great). You can change it until the meeting ends.</p>
            <ToggleGroup
              aria-label="Your rating"
              variant="outline"
              className="flex-wrap"
              value={mine === undefined ? [] : [String(mine)]}
              onValueChange={(value: string[]) => value[0] && rate.mutate(Number(value[0]))}
              disabled={rate.isPending}
            >
              {SCORES.map((score) => (
                <ToggleGroupItem
                  key={score}
                  value={String(score)}
                  aria-label={`Rate ${score}`}
                  className="size-11 text-base font-semibold tabular-nums data-pressed:bg-primary data-pressed:text-primary-foreground"
                >
                  {score}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        ) : (
          <p className="text-muted-foreground">Observers follow along; attending Admins and Team Members rate.</p>
        )}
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
      </div>
    </SectionCard>
  );
}
