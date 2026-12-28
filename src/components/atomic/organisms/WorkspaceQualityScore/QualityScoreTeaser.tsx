"use client";

import { useMemo } from "react";
import { normalizeFromEndpoints } from "@/lib/api-quality-score/normalize-api-input";
import { calculateApiScore } from "@/lib/scoringEngine";
import Meter from "@/components/score/Meter";
import { useWorkspaceStore } from "@/store/workspaceStore";
import styles from "./QualityScoreTeaser.module.css";

/** The spec's real score in the workspace header. Opens the breakdown. */
export default function QualityScoreTeaser() {
  const setOpen = useWorkspaceStore((s) => s.setQualityScoreModalOpen);
  const endpoints = useWorkspaceStore((s) => s.endpoints);
  const score = useMemo(() => calculateApiScore(normalizeFromEndpoints(endpoints)).totalScore, [endpoints]);

  return (
    <button
      type="button"
      className={`${styles.score} focusRing`}
      onClick={() => setOpen(true)}
      aria-haspopup="dialog"
      aria-label={`API score ${score} out of 100. See what lowers it.`}
    >
      <span className={styles.label}>API score</span>
      <strong>{score}</strong>
      <Meter value={score / 100} className={styles.meter} />
    </button>
  );
}
