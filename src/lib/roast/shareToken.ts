import { createHmac, timingSafeEqual } from "node:crypto";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import type { SanitizedRoastReport } from "./types";

/**
 * The whole report, compressed and signed, so a shared link still opens after the serverless
 * instance that made it is gone. The signature stops anyone from publishing an invented report
 * under our name. Links stop opening when the secret changes.
 */
const MAX_BYTES = 64 * 1024;

// Frozen: old links were compressed against this exact text. For a new one, add a version.
const DICTIONARY = Buffer.from(
  `Add a summary and description to each operation.Model standard error responses (400, 404, 500) with a shared error schema.Use plural nouns for collections and kebab-case for multi-word path segments.Add explicit major version segments (e.g. /v1) or document a version header across all operations.Resource segment naming is surprisingly unified across operations.Consistent Naming ConventionsOperations include helpful summaries and descriptions for consumers.Documented Operation IntentGET requests don't sneak payloads into request bodies.Pure GET Semantics: No error responses (4xx/5xx) are documented.: URLs should use kebab-case, not camelCase.: No successful (2xx) response is documented.No URL path versioning detected (e.g. /v1/...)."ruleId":"UNDOCUMENTED_OPERATIONS"SINGULAR_PLURAL_MIX"DUPLICATE_OPERATIONS"VERB_METHOD_MISMATCH"GET_WITH_BODY"ACTION_IN_PATH"UNDERSCORE_PATH"DEEP_NESTING"MISSING_VERSIONING","category":"versioning","count":1,"percentage":5,"representativeEndpoints":["GET /","POST /","PUT /","PATCH /","DELETE /"],"severity":"high","severity":"medium","technicalExplanation":"","humorPriority":0},{"ruleId":"CAMEL_CASE_PATH","category":"naming","count":{"ruleId":"MISSING_ERROR_RESPONSE","category":"errors","count":{"ruleId":"MISSING_SUCCESS_RESPONSE","category":"errors","count":"http-semantics""structure""consistency""documentation"],"strengths":[{"title":"","description":"","ruleId":"CONSISTENT_NAMING"},"ruleId":"DOCS_PRESENT"},"ruleId":"PURE_GET"}],"personality":"CLEAN_API","roast":"","verdict":"","characterCount":0,"tone":"brutal","meme":{"id":"","src":"/memes/.mp4","caption":"","mood":""}},"endpointsCount":0,"score":0,"breakdown":{"naming":20,"http":20,"structure":15,"consistency":15,"versioning":10,"errorHandling":10,"documentation":10},"suggestions":[""]}{"id":"rst_","createdAt":17,"title":"","version":"1.0.0","specUrl":"https:///openapi.json","summary":{"score":0,"statusTier":"QUESTIONABLE","HEALTHY","CHAOTIC","CRIMINAL","NUCLEAR","totalEndpoints":0,"totalFindings":0,"criticalCount":0,"highCount":0,"mediumCount":0,"lowCount":0,"categoryBreakdown":[{"category":"errors","count":0},{"category":"naming","count":0}],"topPatterns":[`,
);

function secret(): string {
  return process.env.AI_QUOTA_SECRET || process.env.GROQ_API_KEY || process.env.OPENROUTER_API_KEY || "";
}

const sign = (payload: string) =>
  createHmac("sha256", secret()).update(`roast-share:1:${payload}`).digest().subarray(0, 16).toString("base64url");

/** Undefined when the server has no secret to sign with; the link then lives as long as the instance. */
export function encodeReport(report: SanitizedRoastReport): string | undefined {
  if (!secret()) return undefined;
  const slim = {
    ...report,
    shareToken: undefined,
    summary: { ...report.summary, topPatterns: report.summary.topPatterns.map((p) => ({ ...p, humorPriority: 0 })) },
  };
  const payload = deflateRawSync(JSON.stringify(slim), { level: 9, dictionary: DICTIONARY }).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function decodeReport(token: string, id: string): SanitizedRoastReport | null {
  const [payload, signature] = token.split(".");
  if (!secret() || !payload || !signature) return null;
  const given = Buffer.from(signature);
  const expected = Buffer.from(sign(payload));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const json = inflateRawSync(Buffer.from(payload, "base64url"), { dictionary: DICTIONARY, maxOutputLength: MAX_BYTES });
    const report = JSON.parse(json.toString()) as SanitizedRoastReport;
    return report.id === id ? { ...report, shareToken: token } : null;
  } catch {
    return null;
  }
}
