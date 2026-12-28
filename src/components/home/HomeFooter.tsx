import type { ReactNode } from "react";
import Image from "next/image";
import ScoreGauge from "@/components/score/ScoreGauge";
import LandingFooter from "@/components/sections/LandingFooter/LandingFooter";
import { OPERATIONS, OUTPUTS } from "./data";
import { Tag } from "./Tag";
import s from "./Home.module.css";

/** The last call: the same field as the hero, with what it gives back rising from the bottom edge. */
export default function HomeFooter({ children, onSupport }: { children: ReactNode; onSupport: () => void }) {
  return (
    <>
      <section className={s.footer} aria-labelledby="closing-heading">
        <div className={s.closing}>
          <Image src="/images/home/dawn.jpg" alt="" fill sizes="(min-width: 1320px) 1240px, 100vw" />
          <div className={s.closingCopy}>
            <h2 id="closing-heading" className={s.h2}>
              Try it on your own API
            </h2>
            <p>Paste the link and the workspace opens in this tab. There is nothing to install.</p>
            <div className={s.field}>{children}</div>
          </div>
          <div className={s.results} aria-hidden>
            <ul>
              {OPERATIONS.map((op) => (
                <li key={op.method + op.path}>
                  <Tag method={op.method} />
                  <code>{op.path}</code>
                </li>
              ))}
            </ul>
            <div>
              <ScoreGauge score={86}>
                <span className={s.outOf}>Swagger Petstore</span>
              </ScoreGauge>
            </div>
            <pre>{OUTPUTS[0].code}</pre>
          </div>
        </div>
        <p className={s.supportLine}>
          APIForge is free and open source.{" "}
          <button type="button" className={s.textLink} onClick={onSupport}>
            Support the project
          </button>
        </p>
      </section>
      <LandingFooter />
    </>
  );
}
