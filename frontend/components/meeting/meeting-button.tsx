"use client";

import { PlayIcon, RadioIcon } from "lucide-react";
import Link from "next/link";

import { teamPageHref } from "@/components/team/team-pages";
import { buttonVariants } from "@/components/ui/button";
import { useCanWrite } from "@/hooks/use-auth";
import { useActiveMeeting } from "@/hooks/use-meeting";

/** "Join meeting" while one runs, else "Start meeting" for those who can start one. */
export function MeetingButton({ teamId }: { teamId: string }) {
  const { data } = useActiveMeeting(teamId);
  const canWrite = useCanWrite();
  if (data === undefined || (data === null && !canWrite)) return null;

  return (
    <Link
      href={data ? `/teams/${teamId}/meetings/${data.id}` : teamPageHref(teamId, "meeting")}
      className={buttonVariants({ className: "h-11 rounded-lg px-5 text-[15px]" })}
    >
      {data ? <RadioIcon className="animate-pulse" /> : <PlayIcon />}
      {data ? "Join meeting" : "Start meeting"}
    </Link>
  );
}
