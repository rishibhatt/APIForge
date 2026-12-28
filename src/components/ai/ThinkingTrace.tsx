"use client";

import { useEffect, useId, useRef, useState } from "react";
import ElapsedTime from "./ElapsedTime";
import ThinkingLine from "./ThinkingLine";
import styles from "./ThinkingTrace.module.css";

interface ThinkingTraceProps {
  /** The model's own reasoning, as it arrives. */
  text: string;
  /** How long the reasoning took; unset while it is still running. */
  ms?: number;
}

/**
 * Live reasoning steps upward in a small window with faded edges (transitions.dev, reasoning stream).
 * When the answer starts it folds into "Thought for 3s", which opens the full text again.
 */
export default function ThinkingTrace({ text, ms }: ThinkingTraceProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const viewRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const live = ms === undefined;

  useEffect(() => {
    const view = viewRef.current;
    const body = textRef.current;
    if (!live || !view || !body) return;
    body.style.transform = `translateY(${Math.min(0, view.clientHeight - body.offsetHeight)}px)`;
  }, [text, live]);

  if (live) {
    return (
      <div className={styles.live}>
        <p className={styles.head}>
          <ThinkingLine text="Thinking" />
          <ElapsedTime />
        </p>
        <div ref={viewRef} className={styles.view} aria-hidden>
          <p ref={textRef} className={styles.text}>
            {text}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`t-acc ${styles.done}`} data-open={open}>
      <button type="button" className={`${styles.toggle} focusRing`} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        Thought for {Math.max(1, Math.round(ms / 1000))}s
        <span className="t-acc-chevron" aria-hidden>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
      <div className="t-acc-panel" id={id}>
        <div className="t-acc-panel-inner">
          <p className={`${styles.text} ${styles.full}`}>{text}</p>
        </div>
      </div>
    </div>
  );
}
