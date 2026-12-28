import type { RoastStatusTier } from "@/lib/roast/types";

export const TIER_LABELS: Record<RoastStatusTier, string> = {
  HEALTHY: "Healthy",
  QUESTIONABLE: "Questionable",
  CHAOTIC: "Chaotic",
  CRIMINAL: "Criminal",
  NUCLEAR: "Nuclear",
};

export function tierFromScore(score: number): RoastStatusTier {
  if (score >= 85) return "HEALTHY";
  if (score >= 70) return "QUESTIONABLE";
  if (score >= 55) return "CHAOTIC";
  if (score >= 40) return "CRIMINAL";
  return "NUCLEAR";
}
