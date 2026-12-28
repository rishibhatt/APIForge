"use client";

import { useEffect, useId, useState } from "react";
import ElapsedTime from "./ElapsedTime";
import ThinkingLine from "./ThinkingLine";
import styles from "./ThinkingTrace.module.css";

export interface ThinkingStep {
  label: string;
  meta?: string;
}

interface ThinkingTraceProps {
  steps: ThinkingStep[];
  /** How long the wait took; unset while it is still running. */
  ms?: number;
}

/** What the assistant works through before it answers. Open while it runs, folds into "Thought for 3s"; the visitor can toggle it at any time. */
export default function ThinkingTrace({ steps, ms }: ThinkingTraceProps) {
  const [choice, setChoice] = useState<boolean | null>(null);
  const [current, setCurrent] = useState(0);
  const id = useId();
  const live = ms === undefined;
  const open = choice ?? live;

  useEffect(() => {
    if (!live || current >= steps.length - 1) return;
    const timer = window.setTimeout(() => setCurrent(current + 1), 900);
    return () => window.clearTimeout(timer);
  }, [live, current, steps.length]);

  return (
    <div className={`t-acc ${styles.trace}`} data-open={open}>
      <button type="button" className={`${styles.toggle} focusRing`} aria-expanded={open} aria-controls={id} onClick={() => setChoice(!open)}>
        {live ? (
          <>
            <ThinkingLine text="Thinking" />
            <ElapsedTime />
          </>
        ) : (
          `Thought for ${Math.max(1, Math.round(ms / 1000))}s`
        )}
        <span className="t-acc-chevron" aria-hidden>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
      <div className="t-acc-panel" id={id}>
        <div className="t-acc-panel-inner">
          <ul className={styles.steps}>
            {(live ? steps.slice(0, current + 1) : steps).map((step, i) => (
              <li key={step.label} className={styles.step}>
                <span className={styles.mark} aria-hidden>
                  {live && i === current ? (
                    <span className={styles.dot} />
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                      <path d="M3 8.5l3.2 3.2L13 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
                <span className={styles.label}>{step.label}</span>
                {step.meta ? <span className={styles.meta}>{step.meta}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
