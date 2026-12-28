import assert from "node:assert/strict";
import { test } from "node:test";
import { SCORE_CATEGORY_MAX } from "@/lib/api-quality-score/types";
import { exampleScore, FAULTS, PILLARS } from "../data";

test("every home page repair raises the real score, and all five reach 100", () => {
  const none = FAULTS.map(() => false);
  const start = exampleScore(none);
  FAULTS.forEach((f, i) => assert.ok(exampleScore(none.map((_, n) => n === i)) > start, f.rule));
  assert.equal(exampleScore(FAULTS.map(() => true)), 100);
});

test("home page pillar weights match the scorer", () => {
  assert.deepEqual(PILLARS.map((p) => p.points), Object.values(SCORE_CATEGORY_MAX));
});
