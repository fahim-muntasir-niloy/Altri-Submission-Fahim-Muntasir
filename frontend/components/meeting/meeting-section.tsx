import { IssuesCard } from "@/components/issues/issues-card";
import { MeetingTodos } from "@/components/meeting/meeting-todos";
import { RatingPanel } from "@/components/meeting/rating-panel";
import { ScorecardCard } from "@/components/scorecard/scorecard-card";
import type { Meeting } from "@/lib/api/meetings";

/** The current section's content: the Team page sections, with all their actions. */
export function MeetingSection({ teamId, meeting }: { teamId: string; meeting: Meeting }) {
  switch (meeting.section) {
    case "scorecard":
      return <ScorecardCard teamId={teamId} />;
    case "ids":
      return (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
          <IssuesCard teamId={teamId} />
          <MeetingTodos teamId={teamId} meeting={meeting} />
        </div>
      );
    case "conclude":
      return (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <MeetingTodos teamId={teamId} meeting={meeting} />
          <RatingPanel teamId={teamId} meeting={meeting} />
        </div>
      );
    default:
      return null;
  }
}
