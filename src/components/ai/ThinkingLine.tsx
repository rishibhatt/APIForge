"use client";

import { useEffect, useState } from "react";

/** One status line that shimmers while it holds, then lifts away for the next (transitions.dev, thinking states). */
export default function ThinkingLine({ text }: { text: string }) {
  const [shown, setShown] = useState(text);
  const [phase, setPhase] = useState<"" | "is-exit" | "is-enter-start">("");

  useEffect(() => {
    if (text === shown) return;
    setPhase("is-exit");
    const swap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--think-swap")) || 150;
    const timer = window.setTimeout(() => {
      setShown(text);
      setPhase("is-enter-start");
    }, swap);
    return () => window.clearTimeout(timer);
  }, [text, shown]);

  useEffect(() => {
    if (phase !== "is-enter-start") return;
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => setPhase(""));
    });
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  return (
    <span className="t-think">
      <span className="srOnly" role="status">
        {text}
      </span>
      <span className="t-think-sizer" aria-hidden>
        {shown}
      </span>
      <span className={`t-think-text ${phase}`} data-text={shown} aria-hidden>
        {shown}
      </span>
    </span>
  );
}
