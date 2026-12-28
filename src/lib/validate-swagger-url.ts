/**
 * Client-side checks before POST /api/swagger/parse.
 * Server still performs authoritative parse; this avoids obviously invalid input.
 */
/** People paste "petstore.swagger.io": a bare domain gets https://, anything else is left alone. */
export function withScheme(input: string): string {
  const t = input.trim();
  return /^[\w-]+(\.[\w-]+)+([:/?#]|$)/.test(t) ? `https://${t}` : t;
}

export function getSpecUrlValidationError(input: string): string | null {
  const t = input.trim();
  if (!t) {
    return "Enter a URL to your OpenAPI or Swagger document.";
  }
  let u: URL;
  try {
    u = new URL(t);
  } catch {
    return "That does not look like a valid URL.";
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    return "Only http:// and https:// URLs are supported.";
  }
  if (!u.hostname || u.hostname.length === 0) {
    return "The URL must include a hostname.";
  }
  return null;
}
