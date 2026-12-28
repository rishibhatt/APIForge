"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useSeen } from "@/hooks/useSeen";
import styles from "./ScoreGauge.module.css";

/** One tick for every two points, across a half circle. */
const TICKS = Array.from({ length: 51 }, (_, i) => i * 2);
const DURATION = 1100;

interface ScoreGaugeProps {
  /** 0 to 100. */
  score: number;
  /** A few words under the number, such as the grade. */
  children?: ReactNode;
  className?: string;
}

/** The API score as a dial. The ticks light up to the score when it comes into view, and follow it when it changes. */
export default function ScoreGauge({ score, children, className = "" }: ScoreGaugeProps) {
  const { ref, seen } = useSeen<HTMLDivElement>();
  const reduced = usePrefersReducedMotion();
  const current = useRef(0);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!seen) return;
    const from = current.current;
    const started = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const p = reduced ? 1 : Math.min(1, Math.max(0, now - started) / DURATION);
      current.current = p === 1 ? score : from + (score - from) * (1 - (1 - p) ** 4);
      setShown(current.current);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [seen, score, reduced]);

  return (
    <div ref={ref} className={`${styles.gauge} ${className}`.trim()}>
      <svg viewBox="0 0 240 126" role="img" aria-label={`${score} out of 100`} className={styles.svg}>
        {TICKS.map((v) => (
          <line
            key={v}
            x1="8"
            x2="24"
            y1="120"
            y2="120"
            className={styles.tick}
            data-on={(shown > 0 && v <= shown) || undefined}
            style={{ "--at": `${v}%`, rotate: `${v * 1.8}deg` } as CSSProperties}
          />
        ))}
        <path d="M-3 116l7 4-7 4z" className={styles.needle} style={{ rotate: `${shown * 1.8}deg` }} />
      </svg>
      <div className={styles.read}>
        <span className={styles.num} aria-hidden>
          {shown === score ? score : Math.round(shown)}
        </span>
        {children}
      </div>
    </div>
  );
}
