import type { Endpoint } from "@/types/api";

/**
 * Deterministic, spec-faithful renderings of an OpenAPI operation. These feed the TypeScript and
 * "AI prompt" generators so facts (names, params, status codes, auth) never depend on the model.
 */

export const NOT_SPECIFIED = "Not specified in the spec";

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function oneLine(s: unknown, max = 200): string {
  if (typeof s !== "string") return "";
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

function cell(s: string): string {
  return s.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

export function pascal(s: string): string {
  return s
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");
}

/**
 * Stable PascalCase base for the per-operation types, e.g. POST /pet -> "PostPet" (so the
 * generated names are PostPetRequest / PostPetResponse), GET /pet/{petId} -> "GetPetByPetId".
 */
export function operationTypeBase(ep: Pick<Endpoint, "method" | "path">): string {
  const method = pascal(ep.method.toLowerCase());
  const segs = ep.path
    .split("/")
    .filter(Boolean)
    .map((seg) => {
      const m = /^\{(.+)\}$/.exec(seg) ?? /^:(.+)$/.exec(seg);
      return m ? `By${pascal(m[1]!)}` : pascal(seg);
    });
  return `${method}${segs.join("")}` || method;
}

function schemaLabel(schema: unknown, depth = 0): string {
  if (!isObj(schema) || depth > 4) return "unknown";
  if (Array.isArray(schema.enum) && schema.enum.length > 0) {
    return schema.enum
      .slice(0, 12)
      .map((v) => JSON.stringify(v))
      .join(" | ");
  }
  const nullable = schema.nullable === true ? " | null" : "";
  const parts = (key: "oneOf" | "anyOf" | "allOf", sep: string): string | null => {
    const arr = schema[key];
    if (!Array.isArray(arr) || arr.length === 0) return null;
    return arr.slice(0, 6).map((s) => schemaLabel(s, depth + 1)).join(sep);
  };
  const one = parts("oneOf", " | ") ?? parts("anyOf", " | ");
  if (one) return `${one}${nullable}`;
  const all = parts("allOf", " & ");
  if (all) return `${all}${nullable}`;

  const t = schema.type;
  if (t === "array") return `${schemaLabel(schema.items, depth + 1)}[]${nullable}`;
  if (t === "object" || isObj(schema.properties)) {
    return `${typeof schema.title === "string" ? schema.title : "object"}${nullable}`;
  }
  const base = Array.isArray(t) ? t.join(" | ") : typeof t === "string" ? t : null;
  if (!base) return typeof schema.title === "string" ? schema.title : "unknown";
  const fmt = typeof schema.format === "string" ? ` (${schema.format})` : "";
  return `${base}${fmt}${nullable}`;
}

const DROP_KEYS = new Set(["example", "examples", "externalDocs", "xml", "x-codegen-request-body-name"]);

/**
 * Compact schema JSON that KEEPS names, types, required, enums and short descriptions (needed for
 * JSDoc), drops examples/vendor keys, guards against cycles and hard-caps the size.
 */
function compactSchemaJson(value: unknown, maxChars: number): string {
  const seen = new WeakSet<object>();
  const prune = (v: unknown, depth: number): unknown => {
    if (v == null || typeof v === "number" || typeof v === "boolean") return v;
    if (typeof v === "string") return v.length > 160 ? `${v.slice(0, 160)}…` : v;
    if (typeof v !== "object") return String(v);
    if (seen.has(v as object)) return "[circular]";
    if (depth > 7) return "…";
    seen.add(v as object);
    let out: unknown;
    if (Array.isArray(v)) {
      const head = v.slice(0, 16).map((x) => prune(x, depth + 1));
      out = v.length > 16 ? [...head, `+${v.length - 16} more`] : head;
    } else {
      const o = v as Obj;
      const rec: Obj = {};
      let n = 0;
      for (const k of Object.keys(o)) {
        if (DROP_KEYS.has(k) || k.startsWith("x-")) continue;
        if (n++ >= 40) {
          rec["…"] = "more keys omitted";
          break;
        }
        rec[k] = prune(o[k], depth + 1);
      }
      out = rec;
    }
    seen.delete(v as object);
    return out;
  };
  try {
    const s = JSON.stringify(prune(value, 0));
    if (s === undefined) return "null";
    if (s.length <= maxChars) return s;
    return `${s.slice(0, maxChars)} /* …trimmed */`;
  } catch {
    return '"[unserializable]"';
  }
}

export interface ParamInfo {
  name: string;
  in: string;
  type: string;
  required: boolean;
  description: string;
  schema: unknown;
}

export function collectParams(ep: Endpoint): ParamInfo[] {
  if (!Array.isArray(ep.parameters)) return [];
  const out: ParamInfo[] = [];
  for (const p of ep.parameters) {
    if (!isObj(p) || typeof p.name !== "string") continue;
    const loc = typeof p.in === "string" ? p.in : "unknown";
    if (loc === "body" || loc === "formData") continue; // Swagger 2: reported as the request body
    const schema = isObj(p.schema) ? p.schema : p;
    out.push({
      name: p.name,
      in: loc,
      type: schemaLabel(schema),
      required: p.required === true || loc === "path",
      description: oneLine(p.description, 160),
      schema,
    });
  }
  return out;
}

export interface BodyInfo {
  contentType: string;
  schema: unknown;
  required: boolean;
}

export function collectRequestBodies(ep: Endpoint): BodyInfo[] {
  const out: BodyInfo[] = [];
  const rb = ep.requestBody;
  if (isObj(rb)) {
    const required = rb.required === true;
    if (isObj(rb.content)) {
      for (const [ct, media] of Object.entries(rb.content)) {
        out.push({
          contentType: ct,
          schema: isObj(media) && "schema" in media ? media.schema : null,
          required,
        });
      }
    } else if (rb.schema !== undefined) {
      out.push({ contentType: "application/json", schema: rb.schema, required });
    }
  }
  if (out.length === 0 && Array.isArray(ep.parameters)) {
    const body = ep.parameters.find((p) => isObj(p) && p.in === "body");
    if (isObj(body)) {
      out.push({
        contentType: "application/json",
        schema: body.schema ?? null,
        required: body.required === true,
      });
    }
    const fields = ep.parameters.filter((p): p is Obj => isObj(p) && p.in === "formData" && typeof p.name === "string");
    if (fields.length > 0) {
      const required = fields.filter((p) => p.required === true).map((p) => p.name);
      out.push({
        contentType: fields.some((p) => p.type === "file") ? "multipart/form-data" : "application/x-www-form-urlencoded",
        schema: {
          type: "object",
          required,
          properties: Object.fromEntries(fields.map((p) => [p.name as string, { ...p, required: undefined }])),
        },
        required: required.length > 0,
      });
    }
  }
  return out;
}

export interface ResponseInfo {
  status: string;
  description: string;
  schemas: Array<{ contentType: string; schema: unknown }>;
}

function collectResponses(ep: Endpoint): ResponseInfo[] {
  if (!isObj(ep.responses)) return [];
  const out: ResponseInfo[] = [];
  for (const [status, r] of Object.entries(ep.responses)) {
    if (!isObj(r)) {
      out.push({ status, description: "", schemas: [] });
      continue;
    }
    const schemas: ResponseInfo["schemas"] = [];
    if (isObj(r.content)) {
      for (const [ct, media] of Object.entries(r.content)) {
        if (isObj(media) && media.schema !== undefined) schemas.push({ contentType: ct, schema: media.schema });
      }
    } else if (r.schema !== undefined) {
      schemas.push({ contentType: "application/json", schema: r.schema });
    }
    out.push({ status, description: oneLine(r.description, 200), schemas });
  }
  out.sort((a, b) => a.status.localeCompare(b.status));
  return out;
}

/** Human-readable auth for an operation, resolving scheme types when the spec's schemes are known. */
export function describeAuth(
  ep: Endpoint,
  securitySchemes?: Record<string, unknown>,
): string {
  if (ep.security === undefined || ep.security === null) return NOT_SPECIFIED;
  if (!Array.isArray(ep.security)) return NOT_SPECIFIED;
  if (ep.security.length === 0) return "None (operation is explicitly public)";
  const alts: string[] = [];
  for (const req of ep.security) {
    if (!isObj(req)) continue;
    const names = Object.keys(req);
    if (names.length === 0) {
      alts.push("None (optional)");
      continue;
    }
    alts.push(
      names
        .map((n) => {
          const def = securitySchemes && isObj(securitySchemes[n]) ? (securitySchemes[n] as Obj) : null;
          const bits: string[] = [];
          if (def) {
            const t = typeof def.type === "string" ? def.type : "";
            const scheme = typeof def.scheme === "string" ? def.scheme : "";
            const loc = typeof def.in === "string" ? def.in : "";
            const hdr = typeof def.name === "string" ? def.name : "";
            bits.push([t, scheme, loc && hdr ? `${loc} ${hdr}` : ""].filter(Boolean).join(" "));
          }
          const scopes = Array.isArray(req[n]) ? (req[n] as unknown[]).filter((s) => typeof s === "string") : [];
          if (scopes.length) bits.push(`scopes: ${scopes.join(", ")}`);
          return bits.length ? `${n} (${bits.join("; ")})` : n;
        })
        .join(" + "),
    );
  }
  return alts.length ? alts.join(" OR ") : NOT_SPECIFIED;
}

export interface ApiMeta {
  specTitle?: string;
  serverUrls?: string[];
  securitySchemes?: Record<string, unknown>;
}

export function describeContext(meta: ApiMeta | undefined): string {
  const name = meta?.specTitle?.trim() || NOT_SPECIFIED;
  const urls = meta?.serverUrls?.filter(Boolean) ?? [];
  const base = urls.length ? urls.join(", ") : NOT_SPECIFIED;
  return `- API name: ${name}\n- Base URL: ${base}`;
}

/** Markdown contract block for one operation (heading level is chosen by the caller). */
export function buildOperationContract(
  ep: Endpoint,
  meta?: ApiMeta,
  opts?: { heading?: string; maxSchemaChars?: number },
): string {
  const max = opts?.maxSchemaChars ?? 1_800;
  const lines: string[] = [];
  if (opts?.heading) lines.push(`${opts.heading} ${ep.method.toUpperCase()} ${ep.path}`, "");
  const summary = oneLine(ep.summary, 200);
  const desc = oneLine(ep.description, 300);
  lines.push(`- Method: ${ep.method.toUpperCase()}`);
  lines.push(`- Path: \`${ep.path}\``);
  lines.push(`- Summary: ${summary || NOT_SPECIFIED}`);
  if (desc && desc !== summary) lines.push(`- Description: ${desc}`);
  lines.push(`- Auth: ${describeAuth(ep, meta?.securitySchemes)}`);
  lines.push("");

  const params = collectParams(ep);
  lines.push("**Parameters (path, query, header)**", "");
  if (params.length === 0) {
    lines.push(`${NOT_SPECIFIED} (no parameters declared).`);
  } else {
    lines.push("| Name | In | Type | Required | Description |", "| --- | --- | --- | --- | --- |");
    for (const p of params) {
      lines.push(
        `| \`${cell(p.name)}\` | ${cell(p.in)} | ${cell(p.type)} | ${p.required ? "yes" : "no"} | ${cell(p.description) || NOT_SPECIFIED} |`,
      );
    }
  }
  lines.push("");

  const bodies = collectRequestBodies(ep);
  lines.push("**Request body**", "");
  if (bodies.length === 0) {
    lines.push("None declared.");
  } else {
    for (const b of bodies) {
      lines.push(
        `- \`${b.contentType}\` (${b.required ? "required" : "optional"}): schema \`${compactSchemaJson(b.schema, max)}\``,
      );
    }
  }
  lines.push("");

  const responses = collectResponses(ep);
  lines.push("**Responses**", "");
  if (responses.length === 0) {
    lines.push(`${NOT_SPECIFIED} (no responses declared).`);
  } else {
    for (const r of responses) {
      const head = `- \`${r.status}\`: ${r.description || NOT_SPECIFIED}`;
      if (r.schemas.length === 0) {
        lines.push(`${head} (no body schema)`);
      } else {
        for (const s of r.schemas.slice(0, 2)) {
          lines.push(`${head}; \`${s.contentType}\` schema \`${compactSchemaJson(s.schema, max)}\``);
        }
      }
    }
  }
  return lines.join("\n");
}

/* -------------------------------------------------------------------------------------------- */
/* Paste-into-IDE prompt: crisp facts that name the types from typegen.ts.                       */
/* -------------------------------------------------------------------------------------------- */

const isSuccess = (status: string) => /^2\d\d$|^2XX$/i.test(status);

export function preferJson<T extends { contentType: string }>(items: T[]): T | undefined {
  return items.find((i) => /json/i.test(i.contentType)) ?? items[0];
}

/** Success and error responses. A lone `default` with no 2xx beside it is the success. */
export function splitResponses(ep: Endpoint): { ok: ResponseInfo[]; errors: ResponseInfo[] } {
  const all = collectResponses(ep);
  const documented = all.filter((r) => isSuccess(r.status));
  const ok = documented.length ? documented : all.filter((r) => r.status === "default");
  return { ok, errors: all.filter((r) => !ok.includes(r)) };
}

export interface OperationNames {
  request?: string;
  response: string;
  error?: string;
}

/** Auth line for one operation, or null when the spec says nothing about it. */
function authLine(ep: Endpoint, meta?: ApiMeta): string | null {
  const auth = describeAuth(ep, meta?.securitySchemes);
  return auth === NOT_SPECIFIED ? null : auth;
}

/** Shared auth when every operation uses the same scheme (shown once instead of per endpoint). */
export function sharedAuth(ops: Endpoint[], meta?: ApiMeta): string | null | undefined {
  const all = ops.map((ep) => authLine(ep, meta));
  return all.every((a) => a === all[0]) ? all[0] : undefined;
}

/**
 * One endpoint as a short block: params, body, success and error responses. Shapes are referenced
 * by type name (the Types block holds them), so no raw schema JSON is repeated here.
 */
export function buildCrispOperation(ep: Endpoint, names: OperationNames): string {
  const summary = oneLine(ep.summary, 120) || oneLine(ep.description, 120);
  const lines = [`### ${ep.method.toUpperCase()} \`${ep.path}\`${summary ? `: ${summary}` : ""}`];

  const params = collectParams(ep);
  if (params.length > 0) {
    lines.push("- Params:");
    for (const p of params) {
      const desc = p.description ? `. ${p.description}` : "";
      lines.push(`  - \`${p.name}\` (${p.in}, ${p.type}, ${p.required ? "required" : "optional"})${desc}`);
    }
  }

  const body = preferJson(collectRequestBodies(ep));
  if (body) {
    const ct = /json/i.test(body.contentType) ? "" : ` as \`${body.contentType}\``;
    lines.push(`- Body (${body.required ? "required" : "optional"})${ct}: shape in \`${names.request}.body\``);
  }

  const { ok, errors } = splitResponses(ep);
  if (ok.length > 0) {
    const parts = ok.map((r) => `\`${r.status}\` ${r.schemas.length > 0 ? `\`${names.response}\`` : "no body"}`);
    lines.push(`- Success: ${parts.join(", ")}`);
  }
  if (errors.length > 0) {
    const parts = errors.map((r) => `\`${r.status}\`${r.description ? ` ${r.description}` : ""}`);
    lines.push(`- Errors: ${parts.join("; ")}`);
  }
  return lines.join("\n");
}

/** One endpoint as a single line, for collections: the Types block already holds every field. */
export function buildOperationLine(ep: Endpoint, names: OperationNames, meta?: ApiMeta, includeAuth = false): string {
  const summary = (oneLine(ep.summary, 90) || oneLine(ep.description, 90)).replace(/[.\s]+$/, "");
  const body = preferJson(collectRequestBodies(ep));
  const { ok, errors } = splitResponses(ep);
  const auth = includeAuth ? authLine(ep, meta) : null;
  const codes = errors.map((r) => r.status).join(", ");
  const facts = [
    names.request ? `takes \`${names.request}\`` : "",
    body && !/json|^\*/i.test(body.contentType) ? `body sent as \`${body.contentType}\`` : "",
    ok.length && ok.every((r) => r.schemas.length === 0) ? `returns ${ok.map((r) => r.status).join(", ")} with no body` : `returns \`${names.response}\``,
    codes ? `errors ${codes}` : "",
    auth ? `auth: ${auth}` : "",
  ].filter(Boolean);
  return `- \`${ep.method.toUpperCase()} ${ep.path}\`${summary ? ` ${summary}` : ""}: ${facts.join("; ")}`;
}
