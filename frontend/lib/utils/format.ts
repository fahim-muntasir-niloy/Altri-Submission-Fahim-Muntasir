import type { Role } from "@/lib/api/auth";
import type { Goal } from "@/lib/api/scorecard";

// Display only. Every business date (weeks, today, overdue) comes from the API.

const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  team_member: "Team Member",
  observer: "Observer",
};

export function roleLabel(role: Role): string {
  return ROLE_LABELS[role];
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

const dayFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const companyDayFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "America/Chicago",
});

/** A plain calendar date from the API ("2026-11-02"), shown as written: "Nov 2". */
function plainDate(isoDate: string, addDays = 0): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + addDays));
}

export function formatDay(isoDate: string): string {
  return dayFormat.format(plainDate(isoDate));
}

/** "Nov 2 – 8", or "Oct 26 – Nov 1" across a month. */
export function formatWeekRange(weekStart: string): string {
  const start = plainDate(weekStart);
  const end = plainDate(weekStart, 6);
  const endText = start.getUTCMonth() === end.getUTCMonth() ? String(end.getUTCDate()) : dayFormat.format(end);
  return `${dayFormat.format(start)} – ${endText}`;
}

/** First week's Monday to the last week's Sunday: "Aug 17 – Nov 15". */
export function formatWeeksSpan(firstWeek: string, lastWeek: string): string {
  return `${formatDay(firstWeek)} – ${dayFormat.format(plainDate(lastWeek, 6))}`;
}

/** A UTC timestamp shown as its day in company time. */
export function formatTimestampDay(isoTimestamp: string): string {
  return companyDayFormat.format(new Date(isoTimestamp));
}

export function formatGoal(goal: Goal): string {
  switch (goal.type) {
    case "at_least":
      return `≥ ${goal.value}`;
    case "at_most":
      return `≤ ${goal.value}`;
    case "exactly":
      return `= ${goal.value}`;
    case "between":
      return `${goal.min} – ${goal.max}`;
  }
}

/** "count" says nothing next to a number; every other unit is shown. */
export function formatUnit(unit: string): string | null {
  return unit === "count" ? null : unit;
}

const companyTimeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Chicago",
});

/** A UTC timestamp shown as its time of day in company time: "9:02 AM". */
export function formatTimestampTime(isoTimestamp: string): string {
  return companyTimeFormat.format(new Date(isoTimestamp));
}

/** A duration as a clock: "4:07", "61:30". Whole seconds, rounded down like a stopwatch. */
export function formatClock(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
