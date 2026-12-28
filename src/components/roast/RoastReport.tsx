"use client";

import { useRef } from "react";
import page from "@/app/roast-my-api/RoastPage.module.css";
import { topFixes } from "@/lib/roast/fixes";
import type { SanitizedRoastReport } from "@/lib/roast/types";
import RoastFinalCTA from "./RoastFinalCTA";
import RoastPoster from "./RoastPoster";
import ShareImage from "./ShareImage";
import { CARD_FORMATS } from "./renderCard";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { useRoastShare } from "./useRoastShare";
import shared from "./RoastSection.module.css";
import styles from "./RoastReport.module.css";

export interface RoastReportProps {
  report: SanitizedRoastReport;
  /** Shared links render read-only: no re-roast, no workspace hand-off. */
  isPublic?: boolean;
  variantNumber?: number;
  isRoasting?: boolean;
  onRoastAgain?: () => void;
  onReset?: () => void;
  onOpenWorkspace?: () => void;
  onSupport?: () => void;
}

/** The result, the images to post, and the few fixes that matter. Path by path suggestions live on the auto-fix page. */
export default function RoastReport({
  report,
  isPublic = false,
  variantNumber,
  isRoasting,
  onRoastAgain,
  onReset,
  onOpenWorkspace,
  onSupport,
}: RoastReportProps) {
  const rootRef = useRef<HTMLElement>(null);
  useScrollReveal(rootRef);
  const s = useRoastShare(report);
  const fixes = topFixes(report.summary.topPatterns);

  return (
    <article ref={rootRef}>
      <RoastPoster
        report={report}
        isPublic={isPublic}
        variantNumber={variantNumber}
        isRoasting={isRoasting}
        onRoastAgain={onRoastAgain}
        onReset={onReset}
      />

      <section className={page.cards} aria-labelledby="images-title">
        <h2 id="images-title" className={page.partsTitle} data-reveal>
          Pick a size and post it
        </h2>
        <ul data-reveal-group>
          {CARD_FORMATS.map((f) => (
            <li key={f.id} data-reveal-item>
              <ShareImage data={s.card} format={f.id} />
              <p>
                <strong>{f.label}</strong> {f.use}
              </p>
              <div className={styles.save}>
                <button type="button" onClick={() => s.saveCard(f.id)} aria-label={`Save the ${f.label.toLowerCase()} image`}>
                  Save
                </button>
                <button type="button" onClick={() => s.copyCard(f.id)} aria-label={`Copy the ${f.label.toLowerCase()} image`}>
                  {s.copied === f.id ? "Copied" : "Copy"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {fixes.length > 0 ? (
        <section className={page.explainer} aria-labelledby="fixes-title">
          <div className={page.partsHead} data-reveal>
            <h2 id="fixes-title" className={page.partsTitle}>
              {fixes.length === 1 ? "Fix this one thing" : `Fix these ${fixes.length} first`}
            </h2>
            {onOpenWorkspace ? (
              <button type="button" className={shared.btnSecondary} onClick={onOpenWorkspace}>
                See suggested paths
              </button>
            ) : null}
          </div>
          <dl className={page.partsList} data-reveal-group>
            {fixes.map(({ ruleId, fix, route, others }) => (
              <div key={ruleId} className={page.part} data-reveal-item>
                <dt>{fix}</dt>
                {route ? (
                  <dd>
                    Start with <code className={styles.route}>{route}</code>
                    {others > 0 ? `, then ${others} more.` : null}
                  </dd>
                ) : null}
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      <RoastFinalCTA
        onSupport={onSupport}
        onCopyBadge={isPublic ? undefined : () => s.copy(s.badge, { key: "badge", title: "Badge copied", description: "Paste the Markdown into your README." })}
      />
    </article>
  );
}
