"use client";

import { useParams } from "next/navigation";

import { IssuesCard } from "@/components/issues/issues-card";
import { RocksCard } from "@/components/rocks/rocks-card";
import { ScorecardCard } from "@/components/scorecard/scorecard-card";
import { TeamPageFrame } from "@/components/team/team-page-frame";
import type { TeamPageId } from "@/components/team/team-pages";
import { TodosCard } from "@/components/todos/todos-card";

type Section = Exclude<TeamPageId, "overview" | "meeting">;

const CARDS: Record<Section, (props: { teamId: string }) => React.ReactNode> = {
  scorecard: ScorecardCard,
  rocks: RocksCard,
  issues: IssuesCard,
  todos: TodosCard,
};

// The Scorecard grid wants the full width; lists read better at a narrower measure.
const WIDTH: Record<Section, string | undefined> = {
  scorecard: undefined,
  rocks: "max-w-5xl",
  issues: "max-w-5xl",
  todos: "max-w-3xl",
};

/** One area of the team on its own page. */
export function TeamSectionPage({ section }: { section: Section }) {
  const { teamId } = useParams<{ teamId: string }>();
  const Card = CARDS[section];
  return (
    <TeamPageFrame teamId={teamId} className={WIDTH[section]}>
      <Card teamId={teamId} />
    </TeamPageFrame>
  );
}
