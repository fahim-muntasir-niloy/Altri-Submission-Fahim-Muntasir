"use client";

import { StarIcon } from "lucide-react";

import { RatingList } from "@/components/meeting/rating-list";
import { StarRating } from "@/components/meeting/star-rating";
import { SectionCard } from "@/components/shared/section-card";
import { useMe } from "@/hooks/use-auth";
import { useRateMeeting } from "@/hooks/use-meeting";
import type { Meeting } from "@/lib/api/meetings";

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
          <div className="grid gap-3">
            <p className="text-body">Your rating, 1 (poor) to 10 (great). You can change it until the meeting ends.</p>
            <StarRating
              value={mine}
              onChange={(score) => rate.mutate(score)}
              className="justify-items-start"
            />
          </div>
        ) : (
          <p className="text-muted-foreground">Observers follow along; attending Admins and Team Members rate.</p>
        )}
        <RatingList meeting={meeting} />
      </div>
    </SectionCard>
  );
}
