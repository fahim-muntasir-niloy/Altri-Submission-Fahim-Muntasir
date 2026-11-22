/** Logo mark + product name. */
export function Brand() {
  return (
    <div className="flex items-center gap-2.5 font-heading text-[17px] font-semibold text-foreground">
      <span
        aria-hidden="true"
        className="grid size-7 place-items-center rounded-md bg-primary text-[13px] text-primary-foreground"
      >
        L10
      </span>
      <span>Team Meetings</span>
    </div>
  );
}
