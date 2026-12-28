import { describe, it } from "node:test";
import assert from "node:assert";
import SwaggerParser from "@apidevtools/swagger-parser";
import ts from "typescript";
import { extractEndpointsFromSpec } from "@/lib/extract-endpoints";
import { sanitizeAndStubMissingRefs } from "@/lib/sanitize-refs";
import { generateTypes } from "@/lib/typegen";
import type { Endpoint } from "@/types/api";

const json = (schema: unknown) => ({ content: { "application/json": { schema } } });
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

const spec = {
  openapi: "3.0.3",
  info: { title: "Shop", version: "1" },
  paths: {
    "/orders": {
      get: {
        summary: "List orders */ quickly",
        parameters: [
          { name: "status", in: "query", schema: ref("Status") },
          { name: "page-size", in: "query", schema: { type: "integer" } },
          { name: "X-Trace", in: "header", schema: { type: "string" } },
        ],
        responses: { "200": { description: "ok", ...json({ type: "array", items: ref("Order") }) }, default: { description: "no", ...json(ref("Error")) } },
      },
      post: {
        requestBody: { required: true, ...json(ref("Order")) },
        responses: { "201": { description: "made", ...json(ref("Order")) }, "422": { description: "bad", ...json(ref("Error")) } },
      },
    },
    "/orders/{order-id}/files": {
      put: {
        parameters: [{ name: "order-id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        requestBody: { content: { "multipart/form-data": { schema: { type: "object", properties: { file: { type: "string", format: "binary" } } } } } },
        responses: { "204": { description: "done" } },
      },
    },
    "/categories": { get: { responses: { "200": { description: "ok", ...json(ref("Category")) } } } },
    "/orders/": { get: { responses: { "200": { description: "ok", ...json(ref("GetOrdersResponse")) } } } },
  },
  components: {
    schemas: {
      Status: { type: "string", enum: ["open", "paid"] },
      Error: { type: "object", required: ["message"], properties: { message: { type: "string" }, details: { type: "object", additionalProperties: { type: "string" } } } },
      Order: {
        type: "object",
        required: ["id", "status"],
        properties: {
          id: { type: "string", format: "uuid", readOnly: true },
          status: ref("Status"),
          note: { type: "string", nullable: true, description: "Shown on the invoice. Optional." },
          "ship-to": { allOf: [ref("Address"), { type: "object", properties: { gate: { type: "string" } } }] },
          payment: { oneOf: [{ type: "string" }, { type: "number" }] },
          tags: { type: "array", items: { oneOf: [{ type: "string" }, { type: "integer" }] } },
        },
      },
      Address: { type: "object", properties: { street: { type: "string" } }, additionalProperties: true },
      Category: { type: "object", properties: { name: { type: "string" }, children: { type: "array", items: ref("Category") } } },
      GetOrdersResponse: { type: "object", properties: { total: { type: "integer" } } },
    },
  },
};

async function load(): Promise<Endpoint[]> {
  const doc = await SwaggerParser.dereference(sanitizeAndStubMissingRefs(spec) as never, { dereference: { circular: "ignore" } });
  // Through JSON, as it reaches the browser: shared objects lose their identity.
  return JSON.parse(JSON.stringify(extractEndpointsFromSpec(doc as never))) as Endpoint[];
}
const schemas = { Category: { ...spec.components.schemas.Category, "x-apiforge-name": "Category" } };

function compileErrors(code: string): string[] {
  const options: ts.CompilerOptions = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, lib: ["lib.es2022.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"], types: [] };
  const host = ts.createCompilerHost(options);
  const read = host.getSourceFile.bind(host);
  host.getSourceFile = (name, v) => (name === "api.ts" ? ts.createSourceFile(name, code, v) : read(name, v));
  return ts.getPreEmitDiagnostics(ts.createProgram(["api.ts"], options, host)).map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n"));
}

describe("generateTypes", () => {
  it("writes types only, which compile under strict, with each shared schema once", async () => {
    const { code } = generateTypes(await load(), schemas);
    assert.deepStrictEqual(compileErrors(code), []);
    assert.strictEqual(code.match(/export interface Order \{/g)?.length, 1);
    assert.ok(!/\bany\b/.test(code));
    assert.ok(code.split("\n\n").every((block) => /^(\/\*\*.*\*\/\n)?export (interface|type) /.test(block)), "no functions, classes or constants");
  });

  it("keeps required flags, enums, nullability and self-references exact", async () => {
    const { code } = generateTypes(await load(), schemas);
    assert.ok(code.includes('export type Status = "open" | "paid";'));
    assert.ok(code.includes("readonly id: string;"));
    assert.ok(code.includes("note?: string | null;"));
    assert.ok(code.includes("children?: Category[];"));
    assert.ok(code.includes("tags?: (string | number)[];"));
    assert.ok(code.includes('"page-size"?: number;'));
  });

  it("avoids clashes with globals, operation names and look-alike paths", async () => {
    const { code } = generateTypes(await load(), schemas);
    assert.ok(code.includes("export interface ErrorSchema {"));
    assert.ok(code.includes("export interface GetOrdersResponseSchema {"));
    assert.ok(code.includes("export type GetOrders2Response = "));
  });

  it("covers every endpoint of a large collection", () => {
    const ops: Endpoint[] = Array.from({ length: 120 }, (_, i) => ({ id: String(i), method: "GET", path: `/items${i}/{id}`, responses: { "200": { description: "ok" } }, parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }] }));
    const { code } = generateTypes(ops);
    assert.strictEqual(code.match(/^export interface Get\w+Request/gm)?.length, 120);
  });

  it("reads Swagger 2 form fields and bodies", () => {
    const op: Endpoint = {
      id: "u", method: "POST", path: "/pet/{petId}/uploadImage",
      parameters: [
        { name: "petId", in: "path", required: true, type: "integer" },
        { name: "file", in: "formData", type: "file" },
      ],
      responses: { "200": { description: "ok", schema: { type: "object", properties: { code: { type: "integer" } } } } },
    };
    const { code } = generateTypes([op]);
    assert.ok(code.includes("file?: Blob;"));
    assert.deepStrictEqual(compileErrors(code), []);
  });
});
