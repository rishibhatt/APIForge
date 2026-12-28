import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { cardOf } from "../card";
import { decodeReport, encodeReport } from "../shareToken";
import type { SanitizedRoastReport } from "../types";

const report: SanitizedRoastReport = {
  id: "rst_test_1",
  createdAt: Date.UTC(2026, 0, 2),
  title: "Swagger Petstore",
  version: "1.0.9",
  specUrl: "https://petstore.swagger.io/v2/swagger.json",
  endpointsCount: 20,
  score: 86,
  breakdown: { naming: 15.5, http: 20, structure: 15, consistency: 15, versioning: 1, errorHandling: 9, documentation: 10 },
  suggestions: ["Model standard error responses (400, 404, 500) with a shared error schema."],
  summary: {
    score: 86, statusTier: "HEALTHY", totalEndpoints: 20, totalFindings: 11, criticalCount: 0, highCount: 0, mediumCount: 11, lowCount: 0,
    categoryBreakdown: [{ category: "errors", count: 11 }],
    topPatterns: [{ ruleId: "MISSING_SUCCESS_RESPONSE", category: "errors", count: 11, percentage: 55, representativeEndpoints: ["POST /pet"], severity: "medium", technicalExplanation: "POST /pet: No successful (2xx) response is documented.", humorPriority: 0 }],
    strengths: [], roast: "`POST /pet` never says it worked.", verdict: "Fine. Ish.", characterCount: 33, tone: "brutal",
  },
};

const before_ = process.env.AI_QUOTA_SECRET;
before(() => { process.env.AI_QUOTA_SECRET = "test-secret"; });
after(() => { if (before_ === undefined) delete process.env.AI_QUOTA_SECRET; else process.env.AI_QUOTA_SECRET = before_; });

test("a share link carries the whole report and stays short", () => {
  const token = encodeReport(report)!;
  assert.deepEqual(decodeReport(token, report.id), { ...report, shareToken: token });
  assert.ok(token.length < 900, `${token.length} characters`);
});

test("an edited, borrowed or foreign token opens nothing", () => {
  const token = encodeReport(report)!;
  assert.equal(decodeReport(`A${token.slice(1)}`, report.id), null);
  assert.equal(decodeReport(token, "rst_other"), null);
  assert.equal(decodeReport("nonsense", report.id), null);
  process.env.AI_QUOTA_SECRET = "another-secret";
  assert.equal(decodeReport(token, report.id), null);
  process.env.AI_QUOTA_SECRET = "test-secret";
});

test("the card names the source and who the API is", () => {
  const card = cardOf(report);
  assert.equal(card.title, "Swagger Petstore v1.0.9");
  assert.equal(card.source, "petstore.swagger.io");
  assert.equal(card.persona, "The Cliffhanger");
  assert.equal(card.line, "11 endpoints that never say how it ends.");
  assert.equal(card.roast, "POST /pet never says it worked.");
  const clean = cardOf({ ...report, specUrl: undefined, summary: { ...report.summary, topPatterns: [] } });
  assert.equal(clean.source, "Uploaded spec");
  assert.equal(clean.persona, "The Teacher's Pet");
  const once = cardOf({ ...report, summary: { ...report.summary, topPatterns: [{ ...report.summary.topPatterns[0]!, count: 1 }] } });
  assert.equal(once.line, "1 endpoint that never says how it ends.");
});
