"use client";

import { useEffect, useState } from "react";

/**
 * The id of the section the reader is looking at: the one whose top is closest above
 * the upper third of the viewport. Ids that aren't on the page are ignored.
 */
export function useActiveSection(ids: readonly string[]): string | undefined {
  const [active, setActive] = useState<string>();
  const key = ids.join(",");

  useEffect(() => {
    const sections = key
      .split(",")
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);
    if (sections.length === 0) return;

    const update = () => {
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      // At the very bottom the last sections may never reach the line, so any top counts.
      const line = atBottom ? Infinity : window.innerHeight / 3;
      // The lowest top above the line wins. Sections side by side (a right-hand column)
      // share a top; the one listed first wins the tie, so order `ids` by importance.
      let current = sections[0];
      for (const section of sections) {
        const top = section.getBoundingClientRect().top;
        if (top <= line && top > current.getBoundingClientRect().top + 1) current = section;
      }
      setActive(current.id);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    // Sections grow as their data loads, which moves the others without a scroll event.
    const resizes = new ResizeObserver(update);
    resizes.observe(document.body);
    return () => {
      window.removeEventListener("scroll", update);
      resizes.disconnect();
    };
  }, [key]);

  return active;
}
