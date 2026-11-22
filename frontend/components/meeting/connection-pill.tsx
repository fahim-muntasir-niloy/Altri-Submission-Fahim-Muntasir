import { LoaderCircleIcon, RadioIcon } from "lucide-react";

import type { SocketStatus } from "@/hooks/use-meeting-socket";

/** "Live" while the socket is up; "Reconnecting…" while it isn't, so a stale screen is never silent. */
export function ConnectionPill({ status }: { status: SocketStatus }) {
  if (status === "live") {
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-ok-bg px-2.5 py-0.5 text-xs font-semibold text-ok">
        <RadioIcon className="size-3.5" aria-hidden="true" />
        Live
      </span>
    );
  }
  return (
    <span
      className="flex items-center gap-1.5 rounded-full bg-warning-bg px-2.5 py-0.5 text-xs font-semibold text-warning"
      role="status"
    >
      <LoaderCircleIcon className="size-3.5 animate-spin" aria-hidden="true" />
      {status === "connecting" ? "Connecting…" : "Reconnecting…"}
    </span>
  );
}
