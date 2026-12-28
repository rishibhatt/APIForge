"use client";

import { useState } from "react";
import Link from "next/link";
import Meter from "@/components/score/Meter";
import ScoreGauge from "@/components/score/ScoreGauge";
import { exampleScore, FAULTS, PILLARS } from "./data";
import s from "./Home.module.css";

export default function ScoreFixer() {
  const [fixed, setFixed] = useState<boolean[]>(() => FAULTS.map(() => false));
  const score = exampleScore(fixed);
  const allFixed = fixed.every(Boolean);

  return (
    <section className={s.section} id="how-it-works" aria-labelledby="fixer-heading">
      <div className={s.scoreGrid}>
        <div className={s.scoreCopy}>
          <h2 id="fixer-heading" className={s.h2}>
            Know what to fix before you ship
          </h2>
          <p>
            Seven fixed rules share 100 points, so the same spec always gets the same score. Fix a route here and watch it move.{" "}
            <Link href="/api-score" className={s.textLink}>
              See how scoring works
            </Link>
          </p>
          <ul className={s.pillars}>
            {PILLARS.map((p, i) => (
              <li key={p.name}>
                {p.name}
                <Meter value={p.points / 20} index={i} plain />
                <b>{p.points}</b>
              </li>
            ))}
          </ul>
        </div>

        <div className={s.scoreCard}>
          <div className={s.scoreTop}>
            <ScoreGauge score={score}>
              <span className={s.outOf}>out of 100</span>
            </ScoreGauge>
            <p className="srOnly" role="status">
              Example score {score} out of 100
            </p>
            <button type="button" className={s.buttonQuiet} onClick={() => setFixed(FAULTS.map(() => !allFixed))}>
              {allFixed ? "Undo the fixes" : "Fix all five"}
            </button>
          </div>
          <ul className={s.faults}>
            {FAULTS.map((f, i) => {
              const { method, path } = fixed[i] ? f.to : f.from;
              const gain = score - exampleScore(fixed.map((x, n) => n !== i && x));
              return (
                <li key={f.rule}>
                  <button
                    type="button"
                    aria-pressed={fixed[i]}
                    onClick={() => setFixed((v) => v.map((x, n) => (n === i ? !x : x)))}
                  >
                    <span className={s.tag} data-method={method}>
                      {method}
                    </span>
                    <code key={path}>{path}</code>
                    <span className={s.rule}>{f.rule}</span>
                    <span className={s.fix}>{fixed[i] ? `+${Number(gain.toFixed(1))}` : "Fix"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
