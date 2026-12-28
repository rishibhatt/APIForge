/** Post-processors that turn raw model text into the exact output formats we promise. */

export function stripThinking(text: string): string {
  return text
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^[\s\S]*?<\/think>/i, "")
    .trim();
}

/** Record separator between streamed reasoning and the answer. */
export const ANSWER_START = "\u001e";

/** Splits a stream sent with `reasoning: true`; before the separator arrives, all of it is reasoning. */
export function splitReasoning(raw: string): { reasoning: string; answer: string | null } {
  const at = raw.indexOf(ANSWER_START);
  return at < 0 ? { reasoning: raw, answer: null } : { reasoning: raw.slice(0, at), answer: raw.slice(at + 1) };
}
