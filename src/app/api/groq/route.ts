import type { Endpoint, GroqStreamTab } from "@/types/api";
import { buildIdePrompt, type PromptApiMeta } from "@/lib/groq-prompts";
import { generateTypes } from "@/lib/typegen";
import { aiBurstGuard, aiErrorResponse } from "@/lib/ai/quota";
import { sanitizeUserText } from "@/lib/ai/guardrails";
import { isEndpoint, isEndpointArray } from "@/lib/validate-endpoint";

import { readJsonObject } from "@/lib/http/read-json-body";

export const runtime = "nodejs";
export const maxDuration = 120;

/** TypeScript and AI prompt text, written from the spec. No model runs, so it costs no AI request. */
function isGroqStreamTab(v: unknown): v is GroqStreamTab {
  return v === "typescript" || v === "prompt";
}

export async function POST(req: Request) {
  const burst = aiBurstGuard(req);
  if (burst) return burst;

  const parsedBody = await readJsonObject(req);
  if (!parsedBody.ok) {
    return aiErrorResponse(
      req,
      parsedBody.status,
      parsedBody.error,
      parsedBody.status === 400 ? "AI_BAD_INPUT" : undefined,
    );
  }
  const body: unknown = parsedBody.body;

  const raw = body as {
    endpoint?: unknown;
    endpoints?: unknown;
    type?: unknown;
    specTitle?: unknown;
    serverUrls?: unknown;
    securitySchemes?: unknown;
    schemas?: unknown;
  };

  if (!isGroqStreamTab(raw.type)) {
    return aiErrorResponse(req, 400, "Invalid type", "AI_BAD_INPUT");
  }

  let scopedList: Endpoint[];
  if (isEndpointArray(raw.endpoints) && raw.endpoints.length > 0) {
    scopedList = raw.endpoints;
  } else if (isEndpoint(raw.endpoint)) {
    scopedList = [raw.endpoint];
  } else {
    return aiErrorResponse(req, 400, "Invalid endpoint or endpoints", "AI_BAD_INPUT");
  }

  // Optional API-level facts (the client may send them; absent => "Not specified in the spec").
  const meta: PromptApiMeta = {
    specTitle: sanitizeUserText(raw.specTitle, 200) || undefined,
    serverUrls: Array.isArray(raw.serverUrls)
      ? raw.serverUrls
          .filter((u): u is string => typeof u === "string")
          .map((u) => sanitizeUserText(u, 300))
          .filter(Boolean)
          .slice(0, 5)
      : undefined,
    securitySchemes:
      raw.securitySchemes &&
      typeof raw.securitySchemes === "object" &&
      !Array.isArray(raw.securitySchemes)
        ? (raw.securitySchemes as Record<string, unknown>)
        : undefined,
  };

  const schemas =
    raw.schemas && typeof raw.schemas === "object" && !Array.isArray(raw.schemas)
      ? (raw.schemas as Record<string, unknown>)
      : {};
  const text = raw.type === "typescript" ? `${generateTypes(scopedList, schemas).code}\n` : buildIdePrompt(scopedList, meta, schemas);
  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
