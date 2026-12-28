import { getPrioritizedGateways, modelParams, resolveCapabilityConfig } from "./config";
import {
  AIError,
  AIModelUnavailableError,
  AIProviderError,
  AIRateLimitError,
  getAIErrorMessage,
  isAIModelUnavailableError,
  isAIRateLimitError,
} from "./errors";
import { aiObservability } from "./observability";
import { stripThinking } from "./output";
import type {
  AIGenerateOptions,
  AIMessage,
  AIResponse,
  AIStreamOptions,
  AIStreamResponse,
  AITokenUsage,
} from "./types";

interface ChatCompletionResponse {
  id?: string;
  model?: string;
  provider?: string;
  choices?: Array<{
    index?: number;
    message?: {
      role?: string;
      content?: string;
    };
    finish_reason?: string;
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  error?: {
    message?: string;
    code?: number | string;
    metadata?: unknown;
  };
}

function normalizeMessages(options: AIGenerateOptions): AIMessage[] {
  if (options.messages && options.messages.length > 0) {
    if (options.system) {
      const hasSystem = options.messages.some((m) => m.role === "system");
      if (!hasSystem) {
        return [{ role: "system", content: options.system }, ...options.messages];
      }
    }
    return options.messages;
  }

  const msgs: AIMessage[] = [];
  if (options.system) {
    msgs.push({ role: "system", content: options.system });
  }
  msgs.push({ role: "user", content: options.prompt });
  return msgs;
}

function parseUsage(usage?: ChatCompletionResponse["usage"]): AITokenUsage | undefined {
  if (!usage) return undefined;
  const promptTokens = usage.prompt_tokens ?? 0;
  const completionTokens = usage.completion_tokens ?? 0;
  const totalTokens = usage.total_tokens ?? promptTokens + completionTokens;
  return { promptTokens, completionTokens, totalTokens };
}

/** One attempt gives up after this long and the next model is tried. */
const ATTEMPT_TIMEOUT_MS = 15_000;

/** A prompt above this would use a model's whole token allowance for the minute, so it is never sent. */
const MAX_PROMPT_CHARS = 26_000;

/** The one error for a chain that ran out: a used-up token allowance wins, with the soonest retry time. */
function chainError(errors: unknown[]): AIError {
  const limits = errors.filter((e): e is AIRateLimitError => e instanceof AIRateLimitError);
  const last = errors[errors.length - 1];
  if (limits.length > 0) {
    const waits = limits.flatMap((e) => (e.retryAfter ? [e.retryAfter] : []));
    return new AIRateLimitError("The AI models are out of tokens", { retryAfter: waits.length ? Math.min(...waits) : undefined, cause: last });
  }
  return new AIError(`All AI models failed. Last error: ${getAIErrorMessage(last)}`, { statusCode: 502, code: "ALL_FALLBACKS_EXHAUSTED", cause: last });
}

const retryAfter = (res: Response) => Number(res.headers.get("retry-after")) || undefined;

const promptChars = (messages: AIMessage[]) => messages.reduce((n, m) => n + m.content.length, 0);

/** 401/403 means the key is wrong for the whole gateway, so its other models are skipped. */
const isKeyRejected = (err: unknown) => [401, 403].includes((err as AIError)?.statusCode ?? 0);

/**
 * Execute a single chat completion HTTP request with bounded timeout.
 */
async function callChatEndpoint(
  model: string,
  messages: AIMessage[],
  options: AIGenerateOptions,
  gateway: { baseURL: string; apiKey: string; name: string },
): Promise<AIResponse> {
  const t0 = performance.now();

  const body: Record<string, unknown> = {
    model,
    messages,
    temperature: options.temperature ?? 0.2,
    ...modelParams(gateway.name, model, options.maxOutputTokens ?? 3072, promptChars(messages)),
  };

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${gateway.apiKey}`,
  };

  if (gateway.name === "OpenRouter") {
    headers["HTTP-Referer"] = "https://apiforge.info";
    headers["X-Title"] = "APIForge";
  }

  const timeoutCtrl = new AbortController();
  const timeoutId = setTimeout(() => timeoutCtrl.abort(), ATTEMPT_TIMEOUT_MS);

  let res: Response;
  let resText: string;
  try {
    res = await fetch(`${gateway.baseURL}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: options.signal ? AbortSignal.any([options.signal, timeoutCtrl.signal]) : timeoutCtrl.signal,
    });
    resText = await res.text();
  } catch (err: unknown) {
    if (options.signal?.aborted) throw err;
    throw new AIProviderError(
      `Gateway ${gateway.name} request timed out or failed: ${(err as Error)?.message || "Network error"}`,
      { model, provider: gateway.name, cause: err },
    );
  } finally {
    clearTimeout(timeoutId);
  }

  const latencyMs = Math.round(performance.now() - t0);

  let json: ChatCompletionResponse;
  try {
    json = JSON.parse(resText);
  } catch {
    throw new AIProviderError(`AI Gateway ${gateway.name} returned HTTP ${res.status}`, {
      statusCode: res.status,
      model,
      provider: gateway.name,
    });
  }

  if (!res.ok || json.error) {
    const errorMsg = json.error?.message || `AI Gateway ${gateway.name} returned status ${res.status}`;
    const statusCode = res.status || (typeof json.error?.code === "number" ? json.error.code : 500);

    if (statusCode === 429 || isAIRateLimitError(errorMsg)) {
      throw new AIRateLimitError(errorMsg, { model, provider: gateway.name, retryAfter: retryAfter(res) });
    }

    if (statusCode === 404 || statusCode === 410 || isAIModelUnavailableError(errorMsg)) {
      throw new AIModelUnavailableError(errorMsg, { model, provider: gateway.name });
    }

    throw new AIProviderError(errorMsg, { statusCode, model, provider: gateway.name });
  }

  const choice = json.choices?.[0];
  const content = stripThinking(choice?.message?.content ?? "");
  if (!content) throw new AIProviderError("The model returned an empty answer", { model, provider: gateway.name });
  if (choice?.finish_reason === "length") {
    throw new AIProviderError("The model's answer was cut off", { model, provider: gateway.name });
  }
  const actualModel = json.model || model;

  return {
    text: content,
    model: actualModel,
    provider: json.provider || gateway.name,
    usage: parseUsage(json.usage),
    latencyMs,
    fallbackUsed: false,
  };
}

/**
 * Executes a resilient, ultra-fast generation with multi-gateway & model fallback.
 */
export async function executeWithFallback(
  options: AIGenerateOptions,
): Promise<AIResponse> {
  const capability = options.capability ?? "general";
  const { primary } = resolveCapabilityConfig(capability);
  const gateways = getPrioritizedGateways();

  if (gateways.length === 0) {
    throw new AIError(
      "No AI API keys configured. Please add OPENROUTER_API_KEY or GROQ_API_KEY to your .env file.",
      { statusCode: 500, code: "MISSING_API_KEY" },
    );
  }

  const messages = normalizeMessages(options);
  if (promptChars(messages) > MAX_PROMPT_CHARS) throw new AIError("Prompt is over the token budget", { statusCode: 413, code: "PROMPT_TOO_LARGE" });
  const attemptedTargets: string[] = [];
  const errors: unknown[] = [];
  let isFirstAttempt = true;

  for (const gateway of gateways) {
    for (const model of gateway.models) {
      const targetKey = `${gateway.name}:${model}`;
      if (attemptedTargets.includes(targetKey)) continue;
      attemptedTargets.push(targetKey);

      const isFallback = !isFirstAttempt;

      try {
        const response = await callChatEndpoint(model, messages, options, gateway);

        aiObservability.recordEvent({
          timestamp: new Date().toISOString(),
          requestedCapability: capability,
          requestedModel: primary,
          actualModel: response.model || model,
          provider: gateway.name,
          latencyMs: response.latencyMs,
          success: true,
          fallbackUsed: isFallback,
        });

        return {
          ...response,
          fallbackUsed: isFallback,
          attemptedModels: attemptedTargets,
        };
      } catch (err: unknown) {
        if (options.signal?.aborted) {
          throw err;
        }

        errors.push(err);
        isFirstAttempt = false;

        aiObservability.recordEvent({
          timestamp: new Date().toISOString(),
          requestedCapability: capability,
          requestedModel: primary,
          actualModel: model,
          provider: gateway.name,
          latencyMs: 0,
          success: false,
          fallbackUsed: isFallback,
          errorMessage: getAIErrorMessage(err),
        });

        if (isKeyRejected(err)) break;
      }
    }
  }

  throw chainError(errors);
}

/** Yields answer text from a chat completion stream. The model's private reasoning is never passed on. */
async function* readAnswer(reader: ReadableStreamDefaultReader<Uint8Array>, onModel: (id: string) => void): AsyncGenerator<string, void> {
  const decoder = new TextDecoder();
  let buffer = "";
  let head = "";
  let started = false;
  let cutOff = false;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      let data;
      try {
        data = JSON.parse(line.slice(5));
      } catch {
        continue; // "[DONE]" and malformed lines
      }
      if (data?.error) throw new AIProviderError(data.error.message || "The AI stream failed");
      if (typeof data?.model === "string" && data.model) onModel(data.model);
      const choice = data?.choices?.[0];
      if (choice?.finish_reason === "length") cutOff = true;
      const delta = choice?.delta?.content;
      if (typeof delta !== "string" || !delta) continue;
      if (started) {
        yield delta;
        continue;
      }
      // Some models put a <think> block in the answer itself: hold back until it has closed.
      head += delta;
      const text = head.replace(/^\s*<think>[\s\S]*?<\/think>/i, "").trimStart();
      if (!text || "<think>".startsWith(text.slice(0, 7).toLowerCase())) continue;
      started = true;
      yield text;
    }
  }
  if (started && cutOff) yield "\n\nThe answer hit its length limit and stops here. Ask for one part of it to get the rest.";
}

/**
 * Execute streaming request with multi-gateway fast failover.
 */
export async function executeStreamWithFallback(
  options: AIStreamOptions,
): Promise<AIStreamResponse> {
  const capability = options.capability ?? "assistant";
  const { primary } = resolveCapabilityConfig(capability);
  const gateways = getPrioritizedGateways();

  if (gateways.length === 0) {
    throw new AIError(
      "No AI API keys configured. Please add OPENROUTER_API_KEY or GROQ_API_KEY to your .env file.",
      { statusCode: 500, code: "MISSING_API_KEY" },
    );
  }

  const messages = normalizeMessages(options);
  if (promptChars(messages) > MAX_PROMPT_CHARS) throw new AIError("Prompt is over the token budget", { statusCode: 413, code: "PROMPT_TOO_LARGE" });
  const errors: unknown[] = [];
  let isFirstAttempt = true;

  for (const gateway of gateways) {
    for (const model of gateway.models) {
      const isFallback = !isFirstAttempt;
      // Limits the wait for the first words of the answer, then each gap between chunks.
      const timeoutCtrl = new AbortController();
      let timeoutId = setTimeout(() => timeoutCtrl.abort(), ATTEMPT_TIMEOUT_MS);

      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${gateway.apiKey}`,
        };

        if (gateway.name === "OpenRouter") {
          headers["HTTP-Referer"] = "https://apiforge.info";
          headers["X-Title"] = "APIForge";
        }

        const body: Record<string, unknown> = {
          model,
          messages,
          temperature: options.temperature ?? 0.15,
          ...modelParams(gateway.name, model, options.maxOutputTokens ?? 3072, promptChars(messages)),
          stream: true,
        };

        const res = await fetch(`${gateway.baseURL}/chat/completions`, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
          signal: options.signal ? AbortSignal.any([options.signal, timeoutCtrl.signal]) : timeoutCtrl.signal,
        });

        if (!res.ok) {
          const errorText = await res.text();
          let errMsg = `HTTP ${res.status}`;
          try {
            const j = JSON.parse(errorText);
            if (j.error?.message) errMsg = j.error.message;
          } catch {
            if (errorText) errMsg = errorText.slice(0, 200);
          }

          if (res.status === 429) {
            throw new AIRateLimitError(errMsg, { model, provider: gateway.name, retryAfter: retryAfter(res) });
          }
          if (res.status === 404 || res.status === 410) {
            throw new AIModelUnavailableError(errMsg, { model, provider: gateway.name });
          }
          throw new AIProviderError(errMsg, { statusCode: res.status, model, provider: gateway.name });
        }

        const reader = res.body?.getReader();
        if (!reader) throw new AIProviderError("No response body received from AI stream");

        // Wait for real answer text before replying, so a model that only reasons falls through to the next one.
        // "openrouter/free" picks a model itself and names it in the stream.
        let actualModel = model;
        const answer = readAnswer(reader, (id) => (actualModel = id));
        const first = await answer.next();
        if (first.done) throw new AIProviderError("The model returned an empty answer", { model, provider: gateway.name });

        const encoder = new TextEncoder();
        let cancelled = false;
        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            const send = (text: string) => {
              if (cancelled) return;
              clearTimeout(timeoutId);
              timeoutId = setTimeout(() => timeoutCtrl.abort(), ATTEMPT_TIMEOUT_MS);
              controller.enqueue(encoder.encode(text));
            };
            try {
              send(first.value);
              for await (const text of answer) send(text);
            } catch {
              send("\n\nThe answer stopped early. Ask again to get the rest.");
            } finally {
              clearTimeout(timeoutId);
              if (!cancelled) controller.close();
            }
          },
          // Client disconnected: stop pulling tokens from the upstream provider.
          cancel(reason) {
            cancelled = true;
            return reader.cancel(reason).catch(() => undefined);
          },
        });

        aiObservability.recordEvent({
          timestamp: new Date().toISOString(),
          requestedCapability: capability,
          requestedModel: primary,
          actualModel,
          provider: gateway.name,
          latencyMs: 0,
          success: true,
          fallbackUsed: isFallback,
        });

        return { stream, model: actualModel, provider: gateway.name };
      } catch (err: unknown) {
        clearTimeout(timeoutId);
        timeoutCtrl.abort();
        if (options.signal?.aborted) throw err;
        errors.push(err);
        isFirstAttempt = false;

        aiObservability.recordEvent({
          timestamp: new Date().toISOString(),
          requestedCapability: capability,
          requestedModel: primary,
          actualModel: model,
          provider: gateway.name,
          latencyMs: 0,
          success: false,
          fallbackUsed: isFallback,
          errorMessage: getAIErrorMessage(err),
        });
        if (isKeyRejected(err)) break;
      }
    }
  }

  throw chainError(errors);
}
