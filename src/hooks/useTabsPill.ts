"use client";

import { useLayoutEffect, useRef } from "react";

/** Moves the `t-tabs-pill` under the tab with aria-selected or aria-pressed. The first position and resizes do not animate. */
export function useTabsPill<T extends HTMLElement = HTMLDivElement>(active: string) {
  const listRef = useRef<T>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const placed = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    const pill = pillRef.current;
    if (!list || !pill) return;
    const place = (animate: boolean) => {
      const tab = list.querySelector<HTMLElement>('[aria-selected="true"], [aria-pressed="true"]');
      if (!tab) return;
      if (!animate) pill.style.transition = "none";
      pill.style.transform = `translateX(${tab.offsetLeft}px)`;
      pill.style.width = `${tab.offsetWidth}px`;
      if (!animate) {
        void pill.offsetWidth;
        pill.style.transition = "";
      }
    };
    place(placed.current === list);
    placed.current = list;
    let first = true;
    const ro = new ResizeObserver(() => {
      // The observer reports once on start; that is not a resize.
      if (first) first = false;
      else place(false);
    });
    ro.observe(list);
    return () => ro.disconnect();
  }, [active]);

  return { listRef, pillRef };
}
