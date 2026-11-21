"use client";

import { ChevronDownIcon, LogOutIcon, RepeatIcon } from "lucide-react";
import { useRouter } from "next/navigation";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar, UserIdentity } from "@/components/users/user-identity";
import { useMe, useSignOut } from "@/hooks/use-auth";

export function UserMenu() {
  const router = useRouter();
  const signOut = useSignOut();
  const user = useMe().data?.user;
  if (!user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-lg px-1.5 py-1 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/40">
        <UserAvatar name={user.name} />
        <span className="hidden text-[15px] font-semibold sm:inline">{user.name}</span>
        <ChevronDownIcon className="size-4 text-muted-foreground" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 p-1">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-2">
            <UserIdentity user={user} />
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="py-2 text-sm" onClick={() => router.push("/login")}>
          <RepeatIcon className="size-4" />
          Switch user
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" className="py-2 text-sm" onClick={signOut}>
          <LogOutIcon className="size-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
