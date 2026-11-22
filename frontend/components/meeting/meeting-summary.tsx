"use client";

import {
  CalendarDaysIcon,
  ChartColumnIcon,
  CircleCheckIcon,
  ClipboardListIcon,
  ListPlusIcon,
  StarIcon,
  UsersRoundIcon,
} from "lucide-react";

import { MeasurableStatusBadge } from "@/components/scorecard/measurable-status";
import { SectionCard } from "@/components/shared/section-card";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/users/user-identity";
import { useMeetingSummary } from "@/hooks/use-meeting";
import { formatDay, formatTimestampDay, formatTimestampTime, formatWeekRange } from "@/lib/utils/format";

function Empty({ children }: { children: string }) {
  return <p className="py-2 text-muted-foreground">{children}</p>;
}

/** What an ended meeting recorded: statuses for the week it reviewed, what it solved and created, who came, the rating. */
export function MeetingSummary({ teamId, meetingId }: { teamId: string; meetingId: string }) {
  const { data, error } = useMeetingSummary(teamId, meetingId, true);
  if (error) return <p className="text-error">{error.message}</p>;
  if (!data) return <Skeleton className="h-96 w-full rounded-xl" />;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-[34px] leading-tight font-semibold tracking-[-0.8px]">
            <ClipboardListIcon className="size-8 text-primary" aria-hidden="true" />
            Meeting summary
          </h1>
          <p className="mt-1.5 flex items-center gap-2 text-body tabular-nums">
            <CalendarDaysIcon className="size-4" aria-hidden="true" />
            {formatTimestampDay(data.started_at)}, {formatTimestampTime(data.started_at)} –{" "}
            {formatTimestampTime(data.ended_at)}
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-5 py-3 shadow-card">
          <StarIcon className="size-6 text-primary" aria-hidden="true" />
          <span className="grid leading-tight">
            <span className="font-heading text-[32px] font-semibold tabular-nums">
              {data.rating === null ? "–" : data.rating}
            </span>
            <span className="text-[13px] text-muted-foreground">
              {data.rating === null ? "No ratings" : "Meeting rating"}
            </span>
          </span>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <SectionCard icon={ChartColumnIcon} title="Scorecard" meta={`Week of ${formatWeekRange(data.scorecard_week)}`}>
          <ul className="divide-y divide-border-soft">
            {data.measurables.map((measurable) => (
              <li key={measurable.measurable_id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="font-heading font-semibold">{measurable.name}</span>
                <MeasurableStatusBadge status={measurable.status} />
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard icon={UsersRoundIcon} title="Attendees" meta={`${data.attendees.length} attended`}>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {data.attendees.map((user) => (
              <li key={user.id} className="flex items-center gap-2.5">
                <UserAvatar name={user.name} className="size-8" />
                {user.name}
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard icon={CircleCheckIcon} title="Issues solved" meta={`${data.issues_solved.length} in this meeting`}>
          {data.issues_solved.length === 0 ? (
            <Empty>No Issues solved.</Empty>
          ) : (
            <ul className="divide-y divide-border-soft">
              {data.issues_solved.map((issue) => (
                <li key={issue.id} className="flex items-center gap-2 py-2.5">
                  <CircleCheckIcon className="size-4 shrink-0 text-ok" aria-hidden="true" />
                  {issue.title}
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard icon={ListPlusIcon} title="To-Dos created" meta={`${data.todos_created.length} in this meeting`}>
          {data.todos_created.length === 0 ? (
            <Empty>No To-Dos created.</Empty>
          ) : (
            <ul className="divide-y divide-border-soft">
              {data.todos_created.map((todo) => (
                <li key={todo.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="grid min-w-0">
                    <span className="truncate font-heading font-semibold">{todo.title}</span>
                    <span className="text-[13px] text-muted-foreground">{todo.owner.name}</span>
                  </span>
                  <span className="text-[13px] whitespace-nowrap text-body tabular-nums">
                    Due {formatDay(todo.due_date)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
