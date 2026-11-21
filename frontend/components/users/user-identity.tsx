import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { User } from "@/lib/api/auth";
import { cn } from "@/lib/utils";
import { initials, roleLabel } from "@/lib/utils/format";

export function UserAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <Avatar className={className}>
      <AvatarFallback className="bg-label text-[13px] font-semibold text-primary">{initials(name)}</AvatarFallback>
    </Avatar>
  );
}

/** Avatar, name and role. `inline` keeps it on one line (select triggers, headers). */
export function UserIdentity({ user, inline = false }: { user: User; inline?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <UserAvatar name={user.name} />
      <span className={cn("flex min-w-0", inline ? "items-baseline gap-2" : "flex-col leading-tight")}>
        <span className="truncate text-[15px] font-semibold text-foreground">{user.name}</span>
        <span className="truncate text-[13px] font-medium text-muted-foreground">{roleLabel(user.role)}</span>
      </span>
    </span>
  );
}
