"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./RollingScore.module.css";

/** A score that rolls up digit by digit, like an odometer, when it scrolls into view or changes. */
export default function RollingScore({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      setSeen(true);
      io.disconnect();
    });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);

  return (
    <span ref={ref} className={styles.reel} data-seen={seen} role="img" aria-label={`${value}`}>
      {Array.from(String(value), (digit, i) => {
        // Each place rolls ten numbers further than the one before it; one more sits past the target for the overshoot.
        const stop = Number(digit) + i * 10;
        return (
          <span key={`${value}-${i}`} className={styles.place} aria-hidden>
            <span className={styles.strip} style={{ "--stop": stop, "--place": i } as React.CSSProperties}>
              {Array.from({ length: stop + 2 }, (_, n) => (
                <span key={n}>{n % 10}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}
