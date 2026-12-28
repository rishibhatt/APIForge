"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import AiOrb from "@/components/ai/AiOrb";
import ElapsedTime from "@/components/ai/ElapsedTime";
import ThinkingLine from "@/components/ai/ThinkingLine";
import styles from "./RoastProgress.module.css";

const STAGES: { label: string; lines: string[] }[] = [
  {
    label: "Fetch the spec",
    lines: ["Knocking on your spec's front door", "Waiting to see if the host answers", "Downloading every last line"],
  },
  {
    label: "Read every endpoint",
    lines: ["Counting verbs hiding in your URLs", "Following every $ref you left dangling", "Listing each endpoint, no skipping"],
  },
  {
    label: "Score it against the rules",
    lines: ["Looking for the 2xx you forgot", "Checking whether that GET deletes things", "Measuring the documentation gaps"],
  },
  {
    label: "Write the roast",
    lines: ["Rehearsing the punchline", "Quoting your own route names back to you", "Deciding how rude is too rude"],
  },
  {
    label: "Pick the meme",
    lines: ["Matching your score to a reaction clip", "Searching for the right facial expression", "Cueing up the clip"],
  },
];

const LAST = STAGES.length - 1;
const STAGE_MS = 650;
const LINE_MS = 2200;
/** Long enough to see the last check draw and the orb settle. */
const EXIT_MS = 800;

export interface RoastProgressProps {
  /** What is being roasted: a host name or file name. */
  target?: string;
  /** True once the report has arrived; the last stage waits for it. */
  done: boolean;
  onComplete: () => void;
}

/** The wait before a roast, shown as an agent working through its steps. */
export default function RoastProgress({ target, done, onComplete }: RoastProgressProps) {
  const [stage, setStage] = useState(0);
  const [tick, setTick] = useState(0);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  });

  // Advance through the stages on a timer, holding on the last one until the report is in.
  useEffect(() => {
    if (stage >= LAST) return;
    const id = window.setTimeout(() => {
      setStage(stage + 1);
      setTick(0);
    }, STAGE_MS);
    return () => window.clearTimeout(id);
  }, [stage]);

  const finished = done && stage >= LAST;

  useEffect(() => {
    if (finished) {
      const id = window.setTimeout(() => onCompleteRef.current(), EXIT_MS);
      return () => window.clearTimeout(id);
    }
    const id = window.setInterval(() => setTick((n) => n + 1), LINE_MS);
    return () => window.clearInterval(id);
  }, [finished]);

  const lines = STAGES[stage]!.lines;
  const line = lines[tick % lines.length]!;

  return (
    <section className={styles.card} aria-label="Roast progress">
      <header className={styles.head}>
        <AiOrb size={64} state={finished ? "idle" : "thinking"} />
        <div className={styles.now}>
          <h2 className={styles.title}>{finished ? "The verdict is in" : `Roasting ${target || "your API"}`}</h2>
          <p className={styles.line}>{finished ? "Opening your report" : <ThinkingLine text={line} />}</p>
        </div>
        {finished ? null : <ElapsedTime />}
      </header>

      <ol className={styles.steps} style={{ "--done": finished ? LAST : stage } as CSSProperties}>
        {STAGES.map(({ label }, i) => {
          const state = finished || i < stage ? "done" : i === stage ? "active" : "idle";
          return (
            <li key={label} data-state={state} aria-current={state === "active" ? "step" : undefined}>
              <span className={styles.mark} aria-hidden>
                <svg viewBox="0 0 20 20">
                  <path d="m5.5 10.4 3 3 6-6.6" pathLength={1} />
                </svg>
              </span>
              {label}
              {state === "done" ? <span className="srOnly">, done</span> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
