"use client";

import { ArrowLeftIcon, SquareIcon, StarIcon } from "lucide-react";
import { useState } from "react";

import { RatingList } from "@/components/meeting/rating-list";
import { StarRating } from "@/components/meeting/star-rating";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useMe } from "@/hooks/use-auth";
import { useEndMeeting, useRateMeeting, useWrapUp } from "@/hooks/use-meeting";
import type { Meeting } from "@/lib/api/meetings";

/**
 * The popup when the facilitator ends the meeting: every attending Admin and Team Member is
 * asked for stars. The facilitator sees who has rated, then ends it or keeps going (which
 * closes the popup for everyone). Others can close it for themselves; Observers never see it.
 */
export function WrapUpDialog({ teamId, meeting }: { teamId: string; meeting: Meeting }) {
  const me = useMe().data?.user;
  const rate = useRateMeeting(teamId, meeting.id);
  const wrapUp = useWrapUp(teamId, meeting.id);
  const end = useEndMeeting(teamId, meeting.id);
  // Closing is per wrap-up: if the facilitator keeps going and ends again later, it reopens.
  const [closedFor, setClosedFor] = useState<string | null>(null);

  const wrapping = meeting.wrapping_up_at;
  const facilitating = me?.id === meeting.facilitator.id;
  const raters = meeting.attendees.filter((user) => user.role !== "observer");
  const canRate = me !== undefined && raters.some((user) => user.id === me.id);
  const mine = meeting.ratings.find((rating) => rating.user_id === me?.id)?.rating;
  const open = wrapping !== null && (facilitating || (canRate && closedFor !== wrapping));
  const busy = wrapUp.isPending || end.isPending;

  function close() {
    if (facilitating) wrapUp.mutate(false);
    else setClosedFor(wrapping);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && close()}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <StarIcon className="size-5 text-primary" aria-hidden="true" />
            {facilitating ? "Rate, then end the meeting" : "Rate this meeting"}
          </DialogTitle>
          <DialogDescription>
            {facilitating
              ? "Everyone attending has been asked to rate. Anyone who hasn't rated when you end is left out of the average."
              : `${meeting.facilitator.name} is ending the meeting. How did it go, 1 (poor) to 10 (great)?`}
          </DialogDescription>
        </DialogHeader>

        {canRate && <StarRating value={mine} onChange={(score) => rate.mutate(score)} className="py-2" />}

        {facilitating && (
          <div className="grid gap-2 border-t border-border pt-4">
            <p className="text-sm font-semibold">
              {meeting.ratings.length} of {raters.length} rated
            </p>
            <RatingList meeting={meeting} />
          </div>
        )}

        <DialogFooter>
          {facilitating ? (
            <>
              <Button variant="outline" className="h-10 rounded-lg px-4 text-sm" disabled={busy} onClick={close}>
                <ArrowLeftIcon />
                Keep going
              </Button>
              <Button
                variant="destructive"
                className="h-10 rounded-lg px-4 text-sm"
                disabled={busy}
                onClick={() => end.mutate()}
              >
                <SquareIcon />
                End meeting
              </Button>
            </>
          ) : (
            <Button className="h-10 rounded-lg px-4 text-sm" onClick={close}>
              {mine === undefined ? "Skip" : "Done"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
