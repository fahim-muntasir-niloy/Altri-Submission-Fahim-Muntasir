"use client";

import { ChevronsUpDownIcon, LogOutIcon, RepeatIcon } from "lucide-react";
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
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { UserAvatar, UserIdentity } from "@/components/users/user-identity";
import { useMe, useSignOut } from "@/hooks/use-auth";
import { roleLabel } from "@/lib/utils/format";

/** The signed-in user, opening Switch user and Sign out. */
export function SidebarUserMenu() {
  const router = useRouter();
  const signOut = useSignOut();
  const { isMobile } = useSidebar();
  const user = useMe().data?.user;
  if (!user) return null;

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                aria-label="Account"
                className="data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground"
              />
            }
          >
            <UserAvatar name={user.name} className="size-8" />
            <span className="grid min-w-0 flex-1 leading-tight">
              <span className="truncate text-sm font-semibold">{user.name}</span>
              <span className="truncate text-xs text-muted-foreground">{roleLabel(user.role)}</span>
            </span>
            <ChevronsUpDownIcon className="ml-auto text-muted-foreground" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent side={isMobile ? "top" : "right"} align="end" className="w-60 p-1">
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
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
