/** Example content for the home page demos. Paths and shapes follow the public Swagger Petstore spec. */

import { calculateApiScore } from "@/lib/api-quality-score/scoringEngine";
import type { RoastCardData } from "@/lib/roast/card";

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export const OPERATIONS: { method: Method; path: string }[] = [
  { method: "GET", path: "/pet/{petId}" },
  { method: "POST", path: "/pet" },
  { method: "PUT", path: "/pet" },
  { method: "DELETE", path: "/pet/{petId}" },
  { method: "GET", path: "/store/inventory" },
];

/** Real pillar weights (SCORE_CATEGORY_MAX); they add up to 100. */
export const PILLARS = [
  { name: "Naming", points: 20 },
  { name: "HTTP semantics", points: 20 },
  { name: "Structure", points: 15 },
  { name: "Consistency", points: 15 },
  { name: "Versioning", points: 10 },
  { name: "Error handling", points: 10 },
  { name: "Documentation", points: 10 },
];

type Route = { method: Method; path: string; requestBody?: unknown };

/** Example five-route spec. Each route carries one fault the real scorer looks for. */
export const FAULTS: { rule: string; from: Route; to: Route }[] = [
  {
    rule: "Verb in the path",
    from: { method: "POST", path: "/orders/create" },
    to: { method: "POST", path: "/orders" },
  },
  {
    rule: "Request body on a GET",
    from: { method: "GET", path: "/search", requestBody: { content: {} } },
    to: { method: "POST", path: "/search", requestBody: { content: {} } },
  },
  {
    rule: "Singular beside plural",
    from: { method: "DELETE", path: "/pet/{id}" },
    to: { method: "DELETE", path: "/pets/{id}" },
  },
  {
    rule: "No version in any path",
    from: { method: "GET", path: "/api/pets" },
    to: { method: "GET", path: "/v1/pets" },
  },
  {
    rule: "No error responses in the spec",
    from: { method: "PUT", path: "/users/{id}" },
    to: { method: "PUT", path: "/users/{id}" },
  },
];

const ERRORS = FAULTS.length - 1;

/** Runs the product's own scorer on the example spec with the given faults repaired. */
export function exampleScore(fixed: boolean[]): number {
  return calculateApiScore(
    FAULTS.map((f, i) => ({
      ...(fixed[i] ? f.to : f.from),
      description: f.rule,
      responses: fixed[ERRORS] ? { "200": {}, "404": {} } : { "200": {} },
    })),
  ).totalScore;
}

/** What Roast says about the Swagger Petstore today. */
export const ROAST_CARD: RoastCardData = {
  title: "Swagger Petstore",
  source: "petstore.swagger.io",
  persona: "The Cliffhanger",
  line: "11 endpoints that never say how it ends.",
  score: 86,
  tier: "HEALTHY",
  verdict: "",
  roast: "",
};

export const OUTPUTS = [
  {
    name: "TypeScript",
    code: `export interface Pet {
  id?: number;
  name: string;
  photoUrls: string[];
  status?: "available" | "pending" | "sold";
}

export interface GetPetByPetIdRequest {
  pathParams: {
    petId: number;
  };
}

export type GetPetByPetIdResponse = Pet;`,
  },
  {
    name: "AI prompt",
    code: `# Task
Integrate GET /pet/{petId} into this codebase.

## Endpoint
- petId (path, integer, required)
- 200: Pet
- 404: Pet not found

## Rules
- Use only the fields listed here.
- Read the base URL from config.
- Throw a typed error on any non-2xx.`,
  },
] as const;

/** Example questions about POST /pet. Each word of an answer streams in; backticks mark code. */
export const ANSWERS = [
  {
    question: "Which fields are required?",
    answer: "`name` and `photoUrls`. The rest of the pet, including `status`, can be left out.",
  },
  {
    question: "What can go wrong?",
    answer: "The spec lists one response, `405` for invalid input. It never says what success looks like.",
  },
  {
    question: "What can status be?",
    answer: "`available`, `pending` or `sold`. Anything else is outside the enum.",
  },
];

export const PAYLOADS = [
  { name: '"Rex"', status: '"available"', photoUrls: '["rex.jpg"]' },
  { name: '"Biscuit"', status: '"pending"', photoUrls: '["biscuit-1.jpg"]' },
  { name: '"Olive"', status: '"sold"', photoUrls: '["olive.png"]' },
];

export const AUTH = {
  Bearer: { header: "Authorization", value: "Bearer ••••••••" },
  Basic: { header: "Authorization", value: "Basic ••••••••" },
  "API key": { header: "api_key", value: "••••••••" },
};
