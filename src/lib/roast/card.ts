import type { RoastStatusTier, SanitizedRoastReport } from "./types";
import { tierFromScore } from "@/components/roast/labels";

/** Everything the roast card says. The page, the saved image and the link preview all use it. */
export interface RoastCardData {
  title: string;
  /** "petstore.swagger.io" */
  source: string;
  /** Who the API is, from its worst habit: "The Shift Key Loyalist". */
  persona: string;
  /** The fact behind the name: "4 camelCase paths. JavaScript sends its love." */
  line: string;
  score: number;
  tier: RoastStatusTier;
  verdict: string;
  roast: string;
}

/** Per rule: who the API is, and the line under it. People post a name, not a lint rule. */
const PERSONAS: Record<string, { persona: string; line: (n: number) => string }> = {
  ACTION_IN_PATH: { persona: "The Verb Collector", line: (n) => `${plural(n, "verb")} in the paths. HTTP brought its own.` },
  CAMEL_CASE_PATH: { persona: "The Shift Key Loyalist", line: (n) => `${plural(n, "camelCase path")}. JavaScript sends its love.` },
  UNDERSCORE_PATH: { persona: "The Underscore Romantic", line: (n) => `${plural(n, "snake_case path")}. Python sends its love.` },
  SINGULAR_PLURAL_MIX: { persona: "The Commitment Issue", line: () => "Singular or plural? It chose both." },
  DEEP_NESTING: { persona: "The Nesting Doll", line: (n) => `${plural(n, "path")} nested too deep. Bring snacks.` },
  DUPLICATE_OPERATIONS: { persona: "The Déjà Vu Dealer", line: (n) => `${plural(n, "duplicate operation")}. Worth saying twice.` },
  GET_WITH_BODY: { persona: "The GET Smuggler", line: (n) => `${plural(n, "GET")} hiding a body. Customs noticed.` },
  VERB_METHOD_MISMATCH: { persona: "The Method Actor", line: (n) => `${plural(n, "path")} playing the wrong HTTP method.` },
  MISSING_ERROR_RESPONSE: { persona: "The Eternal Optimist", line: (n) => `${plural(n, "endpoint")} where nothing ever goes wrong.` },
  MISSING_SUCCESS_RESPONSE: { persona: "The Cliffhanger", line: (n) => `${plural(n, "endpoint")} that never say${n === 1 ? "s" : ""} how it ends.` },
  MISSING_VERSIONING: { persona: "The Free Spirit", line: () => "No version in any path. Labels are for jars." },
  UNDOCUMENTED_OPERATIONS: { persona: "The Strong Silent Type", line: (n) => `${plural(n, "endpoint")} with no description. You had to be there.` },
};

const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

function personaFor(top?: { ruleId: string; count: number }): Pick<RoastCardData, "persona" | "line"> {
  if (!top) return { persona: "The Teacher's Pet", line: "Zero faults found. Nobody likes a show-off." };
  const known = PERSONAS[top.ruleId];
  return known
    ? { persona: known.persona, line: known.line(top.count) }
    : { persona: "The Wild Card", line: `${plural(top.count, "finding")} we have no name for.` };
}

export function cardOf(report: SanitizedRoastReport): RoastCardData {
  const { summary } = report;
  let source = "Uploaded spec";
  try {
    source = new URL(report.specUrl ?? "").host;
  } catch {
    // Pasted specs have no address.
  }
  return {
    title: report.title + (report.version ? ` v${report.version.replace(/^v/i, "")}` : ""),
    source,
    ...personaFor(summary.topPatterns[0]),
    score: report.score,
    tier: summary.statusTier ?? tierFromScore(report.score),
    verdict: summary.verdict,
    roast: summary.roast.replace(/`([^`]+)`/g, "$1"),
  };
}

const example = ({ ruleId, count, ...d }: Pick<RoastCardData, "title" | "score" | "verdict" | "roast"> & { ruleId: string; count: number }): RoastCardData => ({
  ...d,
  ...personaFor({ ruleId, count }),
  source: "Example, not a real API",
  tier: tierFromScore(d.score),
});

export const EXAMPLE_CARDS: RoastCardData[] = [
  example({
    title: "Orders API v3",
    ruleId: "ACTION_IN_PATH",
    count: 14,
    score: 34,
    verdict: "HTTP methods already exist.",
    roast: "POST /getUserOrders puts the verb in the URL, which is like labelling a door DOOR.",
  }),
  example({
    title: "Storefront API v2",
    ruleId: "CAMEL_CASE_PATH",
    count: 9,
    score: 58,
    verdict: "Works on localhost.",
    roast: "GET /products/search carries a body. It will not survive a CDN, a cache, or a Tuesday.",
  }),
  example({
    title: "Invoices API v1",
    ruleId: "MISSING_ERROR_RESPONSE",
    count: 11,
    score: 79,
    verdict: "Optimism is not a schema.",
    roast: "PATCH /invoices/{id} documents no errors at all. Somebody believes in this endpoint.",
  }),
];
