"use client";

import { useEffect } from "react";

const LINKABLE_PREFIXES = ["#note-", "#task-", "#deal-"];

/**
 * Scrolls to and briefly highlights an element when arriving via a
 * #note-{id} / #task-{id} / #deal-{id} hash — used by the dashboard, the
 * Notes page, and the Calendar, all of which link into a customer's detail
 * page and want to land on one specific item.
 */
export function NoteScrollHandler() {
  useEffect(() => {
    const hash = window.location.hash;
    if (!LINKABLE_PREFIXES.some((prefix) => hash.startsWith(prefix))) return;

    const el = document.getElementById(hash.slice(1));
    if (!el) return;

    // Wait a tick for the page to finish laying out before scrolling.
    const timeout = setTimeout(() => {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("ring-2", "ring-brand-400", "bg-brand-50/60");
      setTimeout(() => {
        el.classList.remove("ring-2", "ring-brand-400", "bg-brand-50/60");
      }, 2200);
    }, 150);

    return () => clearTimeout(timeout);
  }, []);

  return null;
}
