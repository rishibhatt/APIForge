import { createHmac, timingSafeEqual } from "node:crypto";
import { AI_REQUEST_LIMIT, AI_WINDOW_MS } from "./usage-types";

/**
 * The visitor's own copy of their AI request times. The in-memory counter is lost whenever the
 * serverless instance restarts; this signed cookie puts the count back.
 * shortcut: clearing cookies on a freshly started instance still resets the count, use a shared
 * store (Netlify Blobs, Redis) if people start doing that.
 */
const COOKIE = "apiforge_ai";

function secret(): string {
  return process.env.AI_QUOTA_SECRET || process.env.GROQ_API_KEY || process.env.OPENROUTER_API_KEY || "";
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(`ai-quota:${payload}`).digest("base64url");
}

/** Request times still inside the window; empty when the cookie is missing, edited or expired. */
export function readQuotaCookie(req: Request, now: number = Date.now()): number[] {
  if (!secret()) return [];
  const raw = new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]*)`).exec(req.headers.get("cookie") ?? "")?.[1];
  const [payload, signature] = raw?.split("~") ?? [];
  if (!payload || !signature) return [];
  const given = Buffer.from(signature);
  const expected = Buffer.from(sign(payload));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return [];
  return payload
    .split(".")
    .map((s) => parseInt(s, 36))
    .filter((t) => t > now - AI_WINDOW_MS && t <= now);
}

export function quotaCookieHeader(timestamps: number[]): string | null {
  if (!secret()) return null;
  const payload = timestamps.slice(-AI_REQUEST_LIMIT).map((t) => t.toString(36)).join(".");
  const attributes = `Path=/api; HttpOnly; SameSite=Lax${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
  return payload
    ? `${COOKIE}=${payload}~${sign(payload)}; Max-Age=${AI_WINDOW_MS / 1000}; ${attributes}`
    : `${COOKIE}=; Max-Age=0; ${attributes}`;
}
