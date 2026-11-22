import { ListPlusIcon } from "lucide-react";

import { SectionCard } from "@/components/shared/section-card";
import { TodoRow } from "@/components/todos/todo-row";
import type { Meeting } from "@/lib/api/meetings";

/** To-Dos created since the meeting started: the follow-ups from IDS, recapped in Conclude. */
export function MeetingTodos({ teamId, meeting }: { teamId: string; meeting: Meeting }) {
  return (
    <SectionCard icon={ListPlusIcon} title="New To-Dos" meta="Created in this meeting">
      {meeting.todos_created.length === 0 ? (
        <p className="py-4 text-center text-muted-foreground">None yet. Add them from an Issue with + To-Do.</p>
      ) : (
        <ul className="divide-y divide-border-soft">
          {meeting.todos_created.map((todo) => (
            <TodoRow key={todo.id} teamId={teamId} todo={todo} />
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
