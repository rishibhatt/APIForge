import type { RoastPattern } from "./types";

/** What to do about each rule, in one sentence. */
const FIXES: Record<string, string> = {
  ACTION_IN_PATH: "Move the verb into the HTTP method: POST /orders instead of POST /createOrder.",
  CAMEL_CASE_PATH: "Use lowercase kebab-case path segments: /order-items instead of /orderItems.",
  UNDERSCORE_PATH: "Replace underscores with hyphens in path segments: /order-items instead of /order_items.",
  SINGULAR_PLURAL_MIX: "Pick plural collection names everywhere: /users and /users/{id}, not /user and /users.",
  DEEP_NESTING: "Keep nesting to one parent level (/users/{id}/orders) and link deeper resources by ID.",
  DUPLICATE_OPERATIONS: "Merge duplicate operations into one path and method, and remove the copy from the spec.",
  GET_WITH_BODY: "Move GET request bodies into query parameters, or switch the operation to POST.",
  VERB_METHOD_MISMATCH: "Match the method to the action: GET reads, POST creates, PUT/PATCH update, DELETE removes.",
  MISSING_ERROR_RESPONSE: "Declare 4xx and 5xx responses with a shared error schema, such as RFC 9457 problem details.",
  MISSING_SUCCESS_RESPONSE: "Declare the 2xx response for every operation, with its response schema.",
  MISSING_VERSIONING: "Add a version to the base path (/v1) or document a version header.",
  UNDOCUMENTED_OPERATIONS: "Add a summary and description to each operation and its parameters.",
};

/** The worst faults with a fix we can name, one route each to start with. */
export function topFixes(patterns: RoastPattern[], limit = 3) {
  return patterns
    .filter((p) => FIXES[p.ruleId])
    .slice(0, limit)
    .map((p) => ({ ruleId: p.ruleId, fix: FIXES[p.ruleId]!, route: p.representativeEndpoints[0], others: p.count - 1 }));
}
