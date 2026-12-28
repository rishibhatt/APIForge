"use client";

import { useEffect, useState } from "react";

/** Keeps an overlay mounted while it closes. `state` is the class for t-modal, t-dropdown and t-toast. */
export function usePresence(open: boolean, closeVar: string) {
  const [mounted, setMounted] = useState(open);
  const [state, setState] = useState<"" | "is-open" | "is-closing">("");

  useEffect(() => {
    if (open) {
      setMounted(true);
      // Two frames: the closed state has to paint once, or there is nothing to animate from.
      let raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(() => setState("is-open"));
      });
      return () => cancelAnimationFrame(raf);
    }
    setState((s) => (s ? "is-closing" : s));
    const ms = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(closeVar)) || 150;
    const timer = window.setTimeout(() => {
      setMounted(false);
      setState("");
    }, ms);
    return () => window.clearTimeout(timer);
  }, [open, closeVar]);

  return { mounted: open || mounted, state };
}
