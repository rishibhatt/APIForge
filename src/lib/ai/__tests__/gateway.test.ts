import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert";
import { executeStreamWithFallback, executeWithFallback } from "../gateway";
import { splitReasoning } from "../output";
import { modelParams } from "../config";
import { applyAiQuotaHeaders, aiUpstreamErrorResponse, consumeAiQuota, peekAiUsage } from "../quota";
import { resetWindowLimits } from "@/lib/security/rate-limit";

const realFetch = globalThis.fetch;
const env = { ...process.env };
let calls: Array<{ url: string; body: Record<string, unknown> }> = [];

function answers(...replies: Array<{ status?: number; text?: string; finish?: string; error?: string }>) {
  calls = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, body: JSON.parse(String(init.body)) });
    const r = replies[Math.min(calls.length, replies.length) - 1]!;
    const body = r.error ? { error: { message: r.error } } : { choices: [{ message: { content: r.text ?? "" }, finish_reason: r.finish ?? "stop" }] };
    return new Response(JSON.stringify(body), { status: r.status ?? 200 });
  }) as typeof fetch;
}

beforeEach(() => {
  process.env.GROQ_API_KEY = "test-groq";
  process.env.OPENROUTER_API_KEY = "test-router";
  for (const k of ["AI_MODEL_PRIMARY", "AI_MODEL_FALLBACKS", "GROQ_MODEL", "GROQ_MODEL_FALLBACK", "AI_GATEWAY_BASE_URL"]) delete process.env[k];
  resetWindowLimits();
});
afterEach(() => {
  globalThis.fetch = realFetch;
  process.env = { ...env };
});

describe("model gateway", () => {
  it("moves on when an answer is empty or cut off", async () => {
    answers({ text: "" }, { text: "half an ans", finish: "length" }, { text: "<think>x</think>Full answer." });
    const res = await executeWithFallback({ prompt: "hi" });
    assert.strictEqual(res.text, "Full answer.");
    assert.strictEqual(calls.length, 3);
  });

  it("tries the next model after a 400 and the next gateway after a rejected key", async () => {
    answers({ status: 400, error: "bad parameter" }, { status: 401, error: "bad key" }, { text: "ok" });
    await executeWithFallback({ prompt: "hi" });
    assert.ok(calls[1]!.url.includes("groq") && calls[2]!.url.includes("openrouter"));
  });

  it("uses the model named in AI_MODEL_PRIMARY first", async () => {
    process.env.AI_MODEL_PRIMARY = "openai/gpt-oss-20b";
    answers({ text: "ok" });
    await executeWithFallback({ prompt: "hi" });
    assert.strictEqual(calls[0]!.body.model, "openai/gpt-oss-20b");
  });

  it("streams the model's reasoning ahead of the answer only when asked", async () => {
    const sse = (delta: object) => `data: ${JSON.stringify({ choices: [{ delta }] })}\n\n`;
    globalThis.fetch = (async () =>
      new Response(sse({ reasoning: "Check the 2xx." }) + sse({ content: "Two " }) + sse({ content: "fields." }) + "data: [DONE]\n\n")) as typeof fetch;
    const read = async (reasoning?: boolean) => new Response(await executeStreamWithFallback({ prompt: "hi", reasoning })).text();
    assert.deepStrictEqual(splitReasoning(await read(true)), { reasoning: "Check the 2xx.", answer: "Two fields." });
    assert.strictEqual(await read(), "Two fields.");
  });

  it("sends each model only the parameters it accepts", () => {
    assert.deepStrictEqual(modelParams("Groq LPU", "openai/gpt-oss-120b", 4096, 700), { max_completion_tokens: 4096, reasoning_effort: "low", include_reasoning: false });
    assert.deepStrictEqual(modelParams("Groq LPU", "qwen/qwen3.8-27b", 4096, 700), { max_completion_tokens: 4096, reasoning_effort: "none" });
    assert.strictEqual(modelParams("Groq LPU", "openai/gpt-oss-120b", 4096, 17_500).max_completion_tokens, 3000);
  });
});

describe("AI request limit", () => {
  const request = (cookie?: string) => new Request("http://localhost/api/ai", { headers: { "x-real-ip": "203.0.113.9", ...(cookie ? { cookie } : {}) } });
  const spend = (cookie?: string) => {
    const req = request(cookie);
    const gate = consumeAiQuota(req);
    assert.ok(gate.ok);
    return applyAiQuotaHeaders(new Headers(), req, gate).get("set-cookie")!.split(";")[0]!;
  };

  it("survives a server restart", async () => {
    let cookie = spend();
    for (let i = 0; i < 4; i++) {
      await new Promise((r) => setTimeout(r, 2));
      cookie = spend(cookie);
    }
    resetWindowLimits(); // what a new serverless instance looks like
    assert.strictEqual(peekAiUsage(request(cookie)).remaining, 35);
    assert.strictEqual(peekAiUsage(request(cookie.replace("~", "~x"))).remaining, 35, "the instance now remembers it");
    resetWindowLimits();
    assert.strictEqual(peekAiUsage(request(cookie.replace("~", "~x"))).remaining, 40, "an edited cookie is ignored");
  });

  it("gives the request back when no model answered", () => {
    const req = request();
    const gate = consumeAiQuota(req);
    assert.ok(gate.ok);
    aiUpstreamErrorResponse(req, new Error("down"), gate);
    assert.strictEqual(peekAiUsage(req).remaining, 40);
  });
});
