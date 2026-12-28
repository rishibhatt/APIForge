import { describe, it } from "node:test";
import assert from "node:assert";
import { buildWorkspaceAssistantApiContext, isWorkspaceAssistantAiContext } from "../workspace-assistant-context";
import { WORKSPACE_ASSISTANT_SYSTEM, buildAssistantUserPrompt } from "../workspace-assistant-prompt";
import { modelParams } from "../ai/config";
import type { Endpoint } from "@/types/api";

const endpoints: Endpoint[] = Array.from({ length: 300 }, (_, i) => ({
  id: String(i),
  method: "GET",
  path: `/v1/items/${i}`,
  summary: "x".repeat(400),
  tags: [i >= 290 ? "Dies" : "Other"],
  responses: { "200": { description: "y".repeat(100_000) } },
}));
const { aiContext } = buildWorkspaceAssistantApiContext({
  specTitle: "Dieroom",
  specVersion: "1",
  endpoints,
  activeEndpoint: endpoints[295]!,
  activeTabLabel: "",
  scopeLabel: "",
  defaultSpecName: "",
});

describe("workspace assistant prompt", () => {
  it("states real counts and lists the selected collection first", () => {
    const prompt = buildAssistantUserPrompt("how many?", aiContext, "general");
    assert.ok(isWorkspaceAssistantAiContext(aiContext));
    assert.ok(prompt.includes("Dieroom (version 1), 300 endpoints in total"));
    assert.ok(prompt.includes("Dies, 10 endpoints"));
    assert.strictEqual(aiContext.allEndpointsSummary[0]!.path, "/v1/items/290");
  });

  it("stays small enough for a full answer whatever the spec or browser sends", () => {
    const prompt = buildAssistantUserPrompt("q".repeat(2_000), { ...aiContext, extra: "z".repeat(1e6) } as typeof aiContext, "general");
    assert.ok(!prompt.includes("zzz"));
    assert.ok(prompt.includes("[cut to fit]"));
    const { max_completion_tokens } = modelParams("Groq LPU", "openai/gpt-oss-120b", 2048, prompt.length + WORKSPACE_ASSISTANT_SYSTEM.length);
    assert.ok((max_completion_tokens as number) >= 1500, String(max_completion_tokens));
  });
});
