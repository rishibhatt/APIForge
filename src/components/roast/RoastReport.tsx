"use client";

import type { SanitizedRoastReport } from "@/lib/roast/types";
import { useRef } from "react";
import { adaptRoastSummaryToPresentation } from "@/lib/roast/presentationAdapter";
import RoastPoster from "./RoastPoster";
import RoastActions from "./RoastActions";
import RoastSubNav from "./RoastSubNav";
import RoastOffences from "./RoastOffences";
import DamageSnapshot from "./DamageSnapshot";
import RoastStrengths from "./RoastStrengths";
import RoastTechnicalDetails from "./RoastTechnicalDetails";
import AutoFixVerdict from "./AutoFixVerdict";
import RoastShare from "./RoastShare";
import RoastFinalCTA from "./RoastFinalCTA";
import { useRoastMotion } from "./useRoastMotion";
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
  useRoastMotion(rootRef);
  const { summary } = report;
  const presentation = adaptRoastSummaryToPresentation(summary);

  const nav = [
    { id: "offences", label: "Worst offences", show: presentation.offences.length > 0 },
    { id: "categories", label: "Where the issues are", show: presentation.heatmap.length > 0 },
    { id: "strengths", label: "What held up", show: true },
    { id: "details", label: "Technical details", show: true },
    { id: "autofix", label: "Auto-fix verdict", show: true },
    { id: "share", label: "Badge & link", show: true },
  ].filter((n) => n.show);

  return (
    <article ref={rootRef} className={styles.report}>
      <RoastPoster report={report} isPublic={isPublic} variantNumber={variantNumber} />
      <RoastActions
        report={report}
        isPublic={isPublic}
        isRoasting={isRoasting}
        onRoastAgain={isPublic ? undefined : onRoastAgain}
        onReset={onReset}
      />

      <RoastSubNav items={nav.map(({ id, label }) => ({ id, label }))} />

      <RoastOffences offences={presentation.offences} />
      <div className={styles.pair}>
        <DamageSnapshot heatmap={presentation.heatmap} totalIssues={summary.totalFindings} />
        <RoastStrengths strengths={summary.strengths} />
      </div>
      <RoastTechnicalDetails summary={summary} breakdown={report.breakdown} suggestions={report.suggestions} />

      <div className={styles.lower}>
        <AutoFixVerdict
          score={summary.score}
          onReset={isPublic ? undefined : onReset}
          onOpenWorkspace={isPublic ? undefined : onOpenWorkspace}
        />
        <RoastShare report={report} />
      </div>

      <RoastFinalCTA onSupport={onSupport} />
    </article>
  );
}
