import type { RoastStatusTier, SanitizedRoastReport } from "./types";
import { categoryLabel, tierFromScore } from "@/components/roast/labels";

/** Everything the roast card says. The page, the saved image and the link preview all use it. */
export interface RoastCardData {
  title: string;
  /** "petstore.swagger.io" */
  source: string;
  /** The most repeated offence: "No success response, 11 times". */
  charge?: string;
  score: number;
  tier: RoastStatusTier;
  verdict: string;
  roast: string;
}

const CHARGE_LABELS: Record<string, string> = {
  ACTION_IN_PATH: "Verb in the path",
  CAMEL_CASE_PATH: "camelCase path",
  UNDERSCORE_PATH: "Underscore in path",
  SINGULAR_PLURAL_MIX: "Singular/plural mix",
  DEEP_NESTING: "Nested too deep",
  DUPLICATE_OPERATIONS: "Duplicate operation",
  GET_WITH_BODY: "GET with a body",
  VERB_METHOD_MISMATCH: "Wrong HTTP method",
  MISSING_ERROR_RESPONSE: "No error response",
  MISSING_SUCCESS_RESPONSE: "No success response",
  MISSING_VERSIONING: "No version anywhere",
  UNDOCUMENTED_OPERATIONS: "No description",
};

export function cardOf(report: SanitizedRoastReport): RoastCardData {
  const { summary } = report;
  let source = "Uploaded spec";
  try {
    source = new URL(report.specUrl ?? "").host;
  } catch {
    // Pasted specs have no address.
  }
  const top = summary.topPatterns[0];
  return {
    title: report.title + (report.version ? ` v${report.version.replace(/^v/i, "")}` : ""),
    source,
    charge: top && (CHARGE_LABELS[top.ruleId] ?? categoryLabel(top.category)) + (top.count > 1 ? `, ${top.count} times` : ""),
    score: report.score,
    tier: summary.statusTier ?? tierFromScore(report.score),
    verdict: summary.verdict,
    roast: summary.roast.replace(/`([^`]+)`/g, "$1"),
  };
}

const example = (d: Omit<RoastCardData, "tier" | "source">): RoastCardData => ({
  ...d,
  source: "Example, not a real API",
  tier: tierFromScore(d.score),
});

export const EXAMPLE_CARDS: RoastCardData[] = [
  example({
    title: "Orders API v3",
    charge: "Verb in the path, 14 times",
    score: 34,
    verdict: "HTTP methods already exist.",
    roast: "POST /getUserOrders puts the verb in the URL, which is like labelling a door DOOR.",
  }),
  example({
    title: "Storefront API v2",
    charge: "camelCase path, 9 times",
    score: 58,
    verdict: "Works on localhost.",
    roast: "GET /products/search carries a body. It will not survive a CDN, a cache, or a Tuesday.",
  }),
  example({
    title: "Invoices API v1",
    charge: "No error response, 11 times",
    score: 79,
    verdict: "Optimism is not a schema.",
    roast: "PATCH /invoices/{id} documents no errors at all. Somebody believes in this endpoint.",
  }),
];
