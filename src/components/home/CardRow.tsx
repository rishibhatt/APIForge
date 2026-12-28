"use client";

import { useEffect, useState } from "react";
import AiOrb from "@/components/ai/AiOrb";
import ThinkingLine from "@/components/ai/ThinkingLine";
import AppLogo, { Wordmark } from "@/components/atomic/atoms/AppLogo/AppLogo";
import RoastCard from "@/components/roast/RoastCard";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useSeen } from "@/hooks/useSeen";
import { ROAST_CARD } from "./data";
import s from "./CardRow.module.css";

function Lockup() {
  return (
    <p className={s.lockup}>
      <AppLogo size={20} />
      <Wordmark size={13} />
      <span className="srOnly">APIForge</span>
    </p>
  );
}

/** The assistant thinks once when the card comes into view, then answers. */
function AskCard() {
  const { ref, seen } = useSeen<HTMLElement>(0.3);
  const reduced = usePrefersReducedMotion();
  const [thinking, setThinking] = useState(false);

  useEffect(() => {
    if (!seen || reduced) return;
    setThinking(true);
    const id = window.setTimeout(() => setThinking(false), 2400);
    return () => window.clearTimeout(id);
  }, [seen, reduced]);

  return (
    <article ref={ref} className={s.card}>
      <Lockup />
      <h2 className={s.lead}>Ask about the endpoint you have open</h2>
      <div className={s.exchange}>
        <p>What can status be?</p>
        <p className={s.answer} data-waiting={thinking || undefined}>
          Available, pending or sold.
        </p>
      </div>
      <p className={s.status} data-waiting={thinking || undefined}>
        <ThinkingLine text={thinking ? "Reading the spec" : "Answered from the spec"} />
      </p>
      <AiOrb size={84} state={thinking ? "thinking" : "idle"} className={s.orb} />
    </article>
  );
}

/** Four posters that follow one link: open it, call it, ask about it, score it. */
export default function CardRow() {
  return (
    <section className={s.row} tabIndex={0} aria-label="What one link gives you">
      <article className={s.card}>
        <h2 className={s.lead}>Paste one link, get the whole API</h2>
        <AiOrb size={148} className={`${s.orb} ${s.orbTop}`} />
        <Lockup />
        <p className={s.quiet}>Swagger Petstore opens as 20 endpoints, grouped and ready to call.</p>
      </article>

      <article className={`${s.card} ${s.split}`}>
        <div className={s.band}>
          <Lockup />
          <h2 className={s.lead}>Send real requests from your browser</h2>
          <p className={s.caption}>Blocked by CORS? It goes out through our proxy instead.</p>
        </div>
        <div className={s.copy}>
          <p>Every response is checked against the schema, so you see which field is missing or has the wrong type.</p>
          <p>Then copy the TypeScript types into your project.</p>
        </div>
      </article>

      <AskCard />

      <RoastCard data={ROAST_CARD} />
    </section>
  );
}
