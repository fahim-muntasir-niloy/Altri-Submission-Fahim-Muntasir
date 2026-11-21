import type { Role } from "@/lib/api/auth";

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
