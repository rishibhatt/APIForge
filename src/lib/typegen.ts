import type { Endpoint } from "@/types/api";
import {
  collectParams,
  collectRequestBodies,
  operationTypeBase,
  pascal,
  preferJson,
  splitResponses,
  type OperationNames,
} from "@/lib/ai/operation-context";
import { SCHEMA_NAME_KEY } from "@/lib/sanitize-refs";

/**
 * TypeScript straight from the spec: no model, so names, required flags and enums are always right
 * and a collection of any size is covered. Shared schemas are declared once and used by name.
 */

type Obj = Record<string, unknown>;
export type NamedSchemas = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

/** Built-in type names; a schema with one of these names gets a "Schema" suffix. */
const RESERVED = new Set([
  "Array", "Blob", "Boolean", "Date", "Error", "FormData", "Function", "Headers", "Map",
  "Number", "Object", "Omit", "Promise", "Record", "Request", "RequestInit", "Response", "Set", "String", "Symbol", "URLSearchParams",
]);

const key = (name: string) => (/^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name));
const literal = (v: unknown) => (isObj(v) || Array.isArray(v) ? "unknown" : JSON.stringify(v));
/** Wraps unions and intersections so `[]` and `&` bind to the whole type. */
const group = (type: string) => (/[|&]/.test(type) && !/^\{[\s\S]*\}$/.test(type) ? `(${type})` : type);
const indent = (text: string) => text.replace(/\n/g, "\n  ");
const unique = (items: string[]) => Array.from(new Set(items));

function comment(schema: Obj, description: unknown = schema.description): string {
  const text = typeof description === "string" ? description.replace(/\s+/g, " ").replace(/\*\//g, "* /").trim() : "";
  const sentence = /^.*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
  const short = sentence.length > 140 ? `${sentence.slice(0, 139)}…` : sentence;
  const format = typeof schema.format === "string" && /date|time|uuid|uri|email/.test(schema.format) ? schema.format : "";
  const parts = [schema.deprecated === true ? "@deprecated" : "", short, short ? "" : format].filter(Boolean);
  return parts.length ? `/** ${parts.join(" ")} */\n` : "";
}

class TypeWriter {
  readonly declarations: string[] = [];
  private readonly names = new Map<string, string>();
  private readonly taken: Set<string>;

  constructor(private readonly schemas: NamedSchemas, operationNames: string[]) {
    this.taken = new Set([...Array.from(RESERVED), ...operationNames]);
  }

  /** Declares a shared schema on first use and returns its TypeScript name. */
  private named(raw: string, schema: unknown): string {
    const known = this.names.get(raw);
    if (known) return known;
    const base = pascal(raw).replace(/^(?=\d)/, "T") || "Schema";
    let name = this.taken.has(base) ? `${base}Schema` : base;
    for (let n = 2; this.taken.has(name); n++) name = `${base}${n}`;
    this.taken.add(name);
    // Registered before the body is written, so a schema that contains itself refers to its name.
    this.names.set(raw, name);
    const slot = this.declarations.push("") - 1;
    const body = this.body(schema);
    const doc = isObj(schema) ? comment(schema) : "";
    this.declarations[slot] = body.startsWith("{") && body.endsWith("}") && !/\n\} [|&]/.test(body)
      ? `${doc}export interface ${name} ${body}`
      : `${doc}export type ${name} = ${body};`;
    return name;
  }

  type(schema: unknown): string {
    if (!isObj(schema)) return schema === false ? "never" : "unknown";
    if (typeof schema.$ref === "string") {
      const raw = decodeURIComponent(schema.$ref.split("/").pop() ?? "").replace(/~1/g, "/").replace(/~0/g, "~");
      return raw in this.schemas ? this.named(raw, this.schemas[raw]) : "unknown";
    }
    const raw = schema[SCHEMA_NAME_KEY];
    return typeof raw === "string" ? this.named(raw, schema) : this.body(schema);
  }

  private body(schema: unknown): string {
    if (!isObj(schema)) return this.type(schema);
    if (typeof schema.$ref === "string") return this.type(schema);
    const types = (Array.isArray(schema.type) ? schema.type : [schema.type]).filter((t): t is string => typeof t === "string");
    const nullable = schema.nullable === true || types.includes("null");
    const base = this.nonNull(schema, types.filter((t) => t !== "null"));
    return nullable && base !== "unknown" && !/(^|\| )null$/.test(base) ? (base ? `${base} | null` : "null") : base || "null";
  }

  private nonNull(schema: Obj, types: string[]): string {
    if ("const" in schema) return literal(schema.const);
    if (Array.isArray(schema.enum) && schema.enum.length) return unique(schema.enum.map(literal)).join(" | ");

    const parts: string[] = [];
    if (Array.isArray(schema.allOf)) parts.push(...schema.allOf.map((s) => group(this.type(s))));
    for (const list of [schema.oneOf, schema.anyOf]) {
      if (Array.isArray(list) && list.length) {
        const options = unique(list.map((s) => this.type(s)));
        parts.push(options.length > 1 ? `(${options.join(" | ")})` : options[0]!);
      }
    }
    if (parts.length) {
      if (isObj(schema.properties)) parts.push(this.object(schema));
      const known = unique(parts).filter((p) => p !== "unknown");
      if (known.length === 1) return known[0]!.replace(/^\(([^()]*)\)$/, "$1");
      return known.join(" & ") || "unknown";
    }

    if (types.length === 0) {
      if (isObj(schema.properties) || schema.additionalProperties !== undefined) return this.object(schema);
      if (schema.items !== undefined) return `${group(this.type(schema.items))}[]`;
      return schema.type === "null" || (Array.isArray(schema.type) && schema.type.length) ? "" : "unknown";
    }
    return types
      .map((type) => {
        switch (type) {
          case "integer":
          case "number":
            return "number";
          case "boolean":
            return "boolean";
          case "string":
            return schema.format === "binary" ? "Blob" : "string";
          case "file":
            return "Blob";
          case "array":
            return `${group(this.type(schema.items))}[]`;
          case "object":
            return this.object(schema);
          default:
            return "unknown";
        }
      })
      .join(" | ");
  }

  private object(schema: Obj): string {
    const properties = isObj(schema.properties) ? Object.entries(schema.properties) : [];
    const extra = schema.additionalProperties;
    if (properties.length === 0) return `Record<string, ${isObj(extra) ? this.type(extra) : extra === false ? "never" : "unknown"}>`;
    const required = new Set(Array.isArray(schema.required) ? schema.required : []);
    const lines = properties.map(([name, value]) => {
      const p = isObj(value) ? value : {};
      return `${comment(p)}${p.readOnly === true ? "readonly " : ""}${key(name)}${required.has(name) ? "" : "?"}: ${this.type(value)};`;
    });
    // Declared fields must fit the index signature, so extra fields are unknown here.
    if (extra === true || isObj(extra)) lines.push("[key: string]: unknown;");
    return `{\n  ${lines.map(indent).join("\n  ")}\n}`;
  }
}

/** One stable type-name base per operation; paths that reduce to the same words get a number. */
export function operationBases(ops: Endpoint[]): Map<Endpoint, string> {
  const taken = new Set<string>();
  return new Map(
    ops.map((ep) => {
      const base = operationTypeBase(ep);
      let name = base;
      for (let n = 2; taken.has(name); n++) name = `${base}${n}`;
      taken.add(name);
      return [ep, name];
    }),
  );
}

const PARTS = [["path", "pathParams"], ["query", "queryParams"], ["header", "headers"]] as const;

/** Interfaces, unions and enums for the given operations, plus the names the AI prompt refers to. */
export function generateTypes(ops: Endpoint[], schemas: NamedSchemas = {}) {
  const bases = operationBases(ops);
  const writer = new TypeWriter(
    schemas,
    Array.from(bases.values()).flatMap((b) => [`${b}Request`, `${b}Response`, `${b}ErrorResponse`]),
  );
  const names = new Map<Endpoint, OperationNames>();
  const blocks: string[] = [];

  for (const ep of ops) {
    const base = bases.get(ep)!;
    const params = collectParams(ep);
    const fields: string[] = [];
    for (const [location, field] of PARTS) {
      const group_ = params.filter((p) => p.in === location);
      if (!group_.length) continue;
      const lines = group_.map((p) => `${comment(isObj(p.schema) ? p.schema : {}, p.description)}${key(p.name)}${p.required ? "" : "?"}: ${writer.type(p.schema)};`);
      fields.push(`${field}${group_.some((p) => p.required) ? "" : "?"}: {\n  ${lines.map(indent).join("\n  ")}\n};`);
    }
    const body = preferJson(collectRequestBodies(ep));
    if (body) fields.push(`body${body.required ? "" : "?"}: ${body.schema == null ? "unknown" : writer.type(body.schema)};`);

    const { ok, errors } = splitResponses(ep);
    const union = (responses: typeof ok) =>
      unique(responses.map((r) => (r.schemas.length ? writer.type(preferJson(r.schemas)!.schema) : "void")));
    const success = union(ok);
    const failure = union(errors.filter((r) => r.schemas.length));

    const op: OperationNames = {
      request: fields.length ? `${base}Request` : undefined,
      response: `${base}Response`,
      error: failure.length ? `${base}ErrorResponse` : undefined,
    };
    names.set(ep, op);
    if (op.request) blocks.push(`export interface ${op.request} {\n  ${fields.map(indent).join("\n  ")}\n}`);
    blocks.push(`export type ${op.response} = ${success.join(" | ") || "unknown"};`);
    if (op.error) blocks.push(`export type ${op.error} = ${failure.join(" | ")};`);
  }
  return { names, code: [...writer.declarations, ...blocks].join("\n\n") };
}
