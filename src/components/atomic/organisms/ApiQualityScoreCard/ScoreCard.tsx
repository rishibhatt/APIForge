"use client";

import { useCallback } from "react";
import type { ApiScoreResult } from "@/lib/api-quality-score/types";
import { SCORE_CATEGORY_MAX } from "@/lib/api-quality-score/types";
import Meter from "@/components/score/Meter";
import ScoreGauge from "@/components/score/ScoreGauge";
import { toast } from "@/components/providers/Toaster/toast";
import type { TranslateFn } from "@/context/LanguageContext";
import styles from "./ScoreCard.module.css";

const BREAKDOWN_KEYS = [
  { key: "naming" as const, labelKey: "qualityScore.breakdown.naming" },
  { key: "http" as const, labelKey: "qualityScore.breakdown.http" },
  { key: "structure" as const, labelKey: "qualityScore.breakdown.structure" },
  { key: "consistency" as const, labelKey: "qualityScore.breakdown.consistency" },
  { key: "versioning" as const, labelKey: "qualityScore.breakdown.versioning" },
  { key: "errorHandling" as const, labelKey: "qualityScore.breakdown.errors" },
  { key: "documentation" as const, labelKey: "qualityScore.breakdown.docs" },
];

/** Translate with an English fallback for keys not yet in en.json (t returns the key when missing). */
function tx(t: TranslateFn, key: string, fallback: string): string {
  const out = t(key);
  return out === key ? fallback : out;
}

function gradeFor(score: number, t: TranslateFn): { letter: string; verdict: string } {
  if (score >= 90) return { letter: "A", verdict: tx(t, "qualityScore.grade.A", "Excellent") };
  if (score >= 80) return { letter: "B", verdict: tx(t, "qualityScore.grade.B", "Strong") };
  if (score >= 70) return { letter: "C", verdict: tx(t, "qualityScore.grade.C", "Fair") };
  if (score >= 50) return { letter: "D", verdict: tx(t, "qualityScore.grade.D", "Needs work") };
  return { letter: "F", verdict: tx(t, "qualityScore.grade.F", "At risk") };
}

function sevClass(sev: "high" | "medium" | "low"): string {
  if (sev === "high") return styles.sevHigh ?? "";
  if (sev === "medium") return styles.sevMed ?? "";
  return styles.sevLow ?? "";
}

/** Per-operation issues are written as "METHOD /path: message". Split the route off so it can render in mono. */
function splitRoute(message: string): { route: string | null; text: string } {
  const m = /^([A-Z]+ \/\S*): (.+)$/.exec(message);
  return m ? { route: m[1] ?? null, text: m[2] ?? message } : { route: null, text: message };
}

interface ScoreCardProps {
  t: TranslateFn;
  result: ApiScoreResult;
  /** id for the card heading; the dialog uses it for aria-labelledby. */
  titleId: string;
  onPreviewAutoFix: () => void;
  onRoastApi: () => void;
  onViewFullAnalysis: () => void;
}

/** The score dialog: the dial and what to do next, then where the points went. */
export default function ScoreCard({ t, result, titleId, onPreviewAutoFix, onRoastApi, onViewFullAnalysis }: ScoreCardProps) {
  const { totalScore, breakdown, issues } = result;
  const previewIssues = issues.slice(0, 2);
  const grade = gradeFor(totalScore, t);

  const copyReport = useCallback(async () => {
    const lines = [
      `${tx(t, "qualityScore.title", "API quality score")}: ${totalScore}/100 (grade ${grade.letter}, ${grade.verdict})`,
      "",
      ...BREAKDOWN_KEYS.map(({ key, labelKey }) => `${t(labelKey)}: ${breakdown[key]}/${SCORE_CATEGORY_MAX[key]}`),
    ];
    if (previewIssues.length > 0) {
      lines.push("", `${t("qualityScore.topIssues")}:`);
      previewIssues.forEach((i) => lines.push(`- [${i.severity}] ${i.message} Fix: ${i.example_fix}`));
    }
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success(tx(t, "qualityScore.report.copied", "Report copied"), { id: "score-report-copy" });
    } catch {
      toast.error(tx(t, "qualityScore.report.copyFailed", "Could not copy the report"), {
        description: tx(t, "qualityScore.report.copyFailedHint", "Your browser blocked clipboard access."),
        id: "score-report-copy",
      });
    }
  }, [t, totalScore, grade.letter, grade.verdict, breakdown, previewIssues]);

  return (
    <article className={styles.card}>
      <div className={styles.lead}>
        <h2 id={titleId} className={styles.title}>
          {t("qualityScore.title")}
        </h2>
        <ScoreGauge score={totalScore}>
          <p className={styles.verdict}>
            {tx(t, "qualityScore.gradeLabel", "Grade")} {grade.letter}. {grade.verdict}
          </p>
        </ScoreGauge>
        <p className={styles.subtitle}>{t("qualityScore.subtitle")}</p>
        <div className={styles.actions}>
          <button type="button" className={`${styles.primary} focusRing`} onClick={onPreviewAutoFix}>
            {tx(t, "qualityScore.ctaAutoFix", "Preview auto-fix")}
          </button>
          <button type="button" className={`${styles.secondary} focusRing`} onClick={onViewFullAnalysis}>
            {t("qualityScore.ctaAnalysis")}
          </button>
        </div>
        <div className={styles.links}>
          <button type="button" className={`${styles.link} focusRing`} onClick={copyReport}>
            {tx(t, "qualityScore.report.copy", "Copy report")}
          </button>
          <button type="button" className={`${styles.link} focusRing`} onClick={onRoastApi}>
            {tx(t, "qualityScore.roastCta", "Roast this API")}
          </button>
        </div>
      </div>

      <div className={styles.details}>
        <section>
          <h3 className={styles.label}>{t("qualityScore.breakdownTitle")}</h3>
          <ul className={styles.pillars}>
            {BREAKDOWN_KEYS.map(({ key, labelKey }, i) => {
              const earned = breakdown[key];
              const max = SCORE_CATEGORY_MAX[key];
              return (
                <li key={key}>
                  <span>{t(labelKey)}</span>
                  <Meter value={earned / max} index={i} />
                  <span className={styles.points}>
                    {earned}
                    <span>/{max}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        {previewIssues.length > 0 ? (
          <section>
            <h3 className={styles.label}>{t("qualityScore.topIssues")}</h3>
            <ul className={styles.issues}>
              {previewIssues.map((issue, i) => {
                const { route, text } = splitRoute(issue.message);
                return (
                  <li key={`${issue.message}-${i}`}>
                    <p>
                      <span className={`${styles.severity} ${sevClass(issue.severity)}`}>
                        {tx(t, `qualityScore.analysis.sev.${issue.severity}`, issue.severity)}
                      </span>
                      {route ? <code>{route}</code> : null}
                    </p>
                    <p>{text}</p>
                    <p className={styles.fix}>{issue.example_fix}</p>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </div>
    </article>
  );
}
