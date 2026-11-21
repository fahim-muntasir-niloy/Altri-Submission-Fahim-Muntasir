import { cn } from "@/lib/utils";

/** Logo mark + product name. `compact` hides the name on phones (app header). */
export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 font-heading text-[17px] font-semibold text-foreground">
      <span
        aria-hidden="true"
        className="grid size-7 place-items-center rounded-md bg-primary text-[13px] text-primary-foreground"
      >
        L10
      </span>
      <span className={cn(compact && "hidden md:inline")}>Team Meetings</span>
    </div>
  );
}
