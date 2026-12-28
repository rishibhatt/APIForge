"use client";

import { useEffect, useState } from "react";

/** Seconds since mount, for the wait before an answer. Hidden from screen readers: it changes ten times a second. */
export default function ElapsedTime() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = performance.now();
    const id = setInterval(() => setSeconds((performance.now() - started) / 1000), 100);
    return () => clearInterval(id);
  }, []);
  return (
    <span aria-hidden style={{ fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums" }}>
      {seconds.toFixed(1)}s
    </span>
  );
}
