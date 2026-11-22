"use client";

import { useSyncExternalStore } from "react";

// One shared 1 s tick for every timer on the page. The value is the monotonic clock
// (performance.now), which only measures time passed and never reads the wall clock.
let now = 0;
const listeners = new Set<() => void>();
let interval: ReturnType<typeof setInterval> | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    now = performance.now();
    interval = setInterval(() => {
      now = performance.now();
      listeners.forEach((notify) => notify());
    }, 1000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) clearInterval(interval);
  };
}

/** The monotonic clock, updated every second while something is listening. 0 on the server. */
export function useTicker(): number {
  return useSyncExternalStore(
    subscribe,
    () => now,
    () => 0,
  );
}
