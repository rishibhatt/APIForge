"use client";

import type { CSSProperties } from "react";
import { useSeen } from "@/hooks/useSeen";
import styles from "./Meter.module.css";

interface MeterProps {
  /** 0 to 1. */
  value: number;
  /** One colour, for bars that show an amount and not a score. */
  plain?: boolean;
  /** Position in a list: later rows fill a little later. */
  index?: number;
  className?: string;
}

/** A row of fine ticks that fills from the left. Decorative: print the number beside it. */
export default function Meter({ value, plain, index = 0, className = "" }: MeterProps) {
  const { ref, seen } = useSeen<HTMLSpanElement>();
  return (
    <span
      ref={ref}
      className={`${styles.meter} ${className}`.trim()}
      data-plain={plain || undefined}
      style={{ "--fill": seen ? Math.min(1, Math.max(0, value)) : 0, "--i": index } as CSSProperties}
      aria-hidden
    >
      <span />
    </span>
  );
}
