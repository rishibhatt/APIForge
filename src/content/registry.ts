import type {
  KnowledgeItem,
  ContentCategory,
  ContentCluster,
  ContentBlock,
} from "./types";
import { CANONICAL_AUTHOR } from "./authors";
import { CLUSTERS_REGISTRY } from "./clusters";
import { readingTimeFor } from "./metrics";
import { guideSources } from "@/content/guides/index";

// Glossary imports
import openapiGlossary from "@/content/glossary/openapi.json";
import swaggerGlossary from "@/content/glossary/swagger.json";
import restApiGlossary from "@/content/glossary/rest-api.json";
import jsonSchemaGlossary from "@/content/glossary/json-schema.json";
import apiContractGlossary from "@/content/glossary/api-contract.json";
import apiVersioningGlossary from "@/content/glossary/api-versioning.json";
import idempotencyGlossary from "@/content/glossary/idempotency.json";
import paginationGlossary from "@/content/glossary/pagination.json";
import rateLimitingGlossary from "@/content/glossary/rate-limiting.json";
import oauthGlossary from "@/content/glossary/oauth.json";
import bearerTokenGlossary from "@/content/glossary/bearer-token.json";
import httpStatusCodeGlossary from "@/content/glossary/http-status-code.json";
import apiGatewayGlossary from "@/content/glossary/api-gateway.json";
import schemaValidationGlossary from "@/content/glossary/schema-validation.json";
import apiDocumentationGlossary from "@/content/glossary/api-documentation.json";

// Examples imports
import goodOpenapiExample from "@/content/examples/good-openapi-example.json";
import badOpenapiExample from "@/content/examples/bad-openapi-example.json";
import openapiErrorResponseExample from "@/content/examples/openapi-error-response-example.json";
import openapiPaginationExample from "@/content/examples/openapi-pagination-example.json";
import openapiAuthenticationExample from "@/content/examples/openapi-authentication-example.json";

// Comparison imports
import apiforgeVsSpectral from "@/content/comparisons/apiforge-vs-spectral.json";
import apiforgeVsSwaggerEditor from "@/content/comparisons/apiforge-vs-swagger-editor.json";
import apiforgeVsPostman from "@/content/comparisons/apiforge-vs-postman.json";

interface RawArticleData {
  slug: string;
  title: string;
  description: string;
  excerpt?: string;
  category?: string;
  publishedAt?: string;
  updatedAt?: string;
  readingTime?: string;
  author?: string;
  content: ContentBlock[];
  faqs?: Array<{ question: string; answer: string }>;
  featured?: boolean;
  keywords?: string[];
  tags?: string[];
  cluster?: ContentCluster;
  primaryKeyword?: string;
}

interface RawGlossaryData {
  slug: string;
  term: string;
  definition: string;
  category?: string;
  detailedExplanation: string;
  codeExample?: { language: string; code: string; caption?: string };
  commonMistakes?: string[];
  related: string[];
  relatedToolHref?: string;
  relatedToolTitle?: string;
  faqs?: Array<{ question: string; answer: string }>;
  publishedAt?: string;
  updatedAt?: string;
}

interface RawExampleData {
  slug: string;
  title: string;
  description: string;
  category?: string;
  problemStatement: string;
  badExample: { code: string; language: string; explanation: string };
  goodExample: { code: string; language: string; explanation: string };
  apiforgeChecks?: string[];
  related: string[];
  faqs?: Array<{ question: string; answer: string }>;
  publishedAt?: string;
  updatedAt?: string;
}

interface RawComparisonData {
  slug: string;
  title: string;
  description: string;
  competitorName: string;
  heroSubtitle?: string;
  verdict: string;
  featuresTable: Array<{ feature: string; apiforge: string; competitor: string; notes?: string }>;
  sections: Array<{ title: string; description?: string; apiforgeWay: string; competitorWay: string }>;
  faqs?: Array<{ question: string; answer: string }>;
  sources?: Array<{ title: string; url: string; source: string }>;
  publishedAt?: string;
  updatedAt?: string;
}

function convertArticleToItem(article: RawArticleData): KnowledgeItem {
  const slug = article.slug;
  let cluster: ContentCluster = "openapi";

  if (slug.includes("security") || slug.includes("oauth")) cluster = "api-security";
  else if (slug.includes("testing")) cluster = "api-testing";
  else if (slug.includes("documentation")) cluster = "api-documentation";
  else if (slug.includes("versioning")) cluster = "api-versioning";
  else if (slug.includes("error")) cluster = "api-errors";
  else if (slug.includes("pagination") || slug.includes("rate-limiting")) cluster = "api-performance";
  else if (slug.includes("rest-api")) cluster = "rest-api";
  else if (slug.includes("quality") || slug.includes("checklist")) cluster = "api-quality";
  if (article.cluster && CLUSTERS_REGISTRY[article.cluster]) cluster = article.cluster;

  return {
    id: `guide-${article.slug}`,
    type: "guide",
    slug: article.slug,
    title: article.title,
    description: article.description,
    excerpt: article.excerpt || article.description,
    cluster,
    category: (article.category as ContentCategory) || "openapi",
    primaryIntent: "informational",
    audience: "all-developers",
    difficulty: "intermediate",
    publishedAt: article.publishedAt || "2026-09-01",
    updatedAt: article.updatedAt || article.publishedAt,
    readingTime: readingTimeFor(article.content),
    author: article.author || CANONICAL_AUTHOR.id || "rishab",
    blocks: article.content,
    answerFirst: article.description,
    faqs: article.faqs || [],
    featured: article.featured || false,
    seo: {
      title: article.title,
      description: article.description,
      keywords: article.keywords || article.tags || [],
    },
    tags: article.tags || [],
    keywords: article.keywords || [],
    primaryKeyword: article.primaryKeyword,
    tool: CLUSTERS_REGISTRY[cluster] ? {
      href: CLUSTERS_REGISTRY[cluster].defaultToolHref,
      title: CLUSTERS_REGISTRY[cluster].defaultToolTitle,
      buttonText: "Try Tool Now",
    } : undefined,
  };
}

function convertGlossaryToItem(g: RawGlossaryData): KnowledgeItem {
  let cluster: ContentCluster = "openapi";
  if (g.slug.includes("oauth") || g.slug.includes("bearer")) cluster = "api-security";
  else if (g.slug.includes("http")) cluster = "http";
  else if (g.slug.includes("rest")) cluster = "rest-api";
  else if (g.slug.includes("json-schema")) cluster = "json-schema";
  else if (g.slug.includes("idempotency")) cluster = "api-reliability";
  else if (g.slug.includes("versioning")) cluster = "api-versioning";

  const blocks: ContentBlock[] = [
    { type: "paragraph", text: g.detailedExplanation },
  ];

  if (g.codeExample) {
    blocks.push({
      type: "code",
      language: g.codeExample.language,
      code: g.codeExample.code,
      caption: g.codeExample.caption,
    });
  }

  if (g.commonMistakes && g.commonMistakes.length > 0) {
    blocks.push({
      type: "checklist",
      title: "Common Mistakes to Avoid",
      items: g.commonMistakes.map((m) => ({ text: m })),
    });
  }

  blocks.push({ type: "relatedContent", slugs: g.related });

  return {
    id: `glossary-${g.slug}`,
    type: "glossary",
    slug: g.slug,
    title: `What is ${g.term}?`,
    description: g.definition,
    excerpt: g.definition,
    cluster,
    category: (g.category as ContentCategory) || "openapi",
    primaryIntent: "informational",
    audience: "all-developers",
    difficulty: "beginner",
    publishedAt: g.publishedAt || "2026-09-10",
    updatedAt: g.updatedAt || g.publishedAt,
    author: CANONICAL_AUTHOR.id || "rishab",
    blocks,
    answerFirst: g.definition,
    mistakes: g.commonMistakes || [],
    faqs: g.faqs || [],
    seo: {
      title: `What is ${g.term}? API Glossary — APIForge`,
      description: g.definition,
      keywords: [g.term, "API Glossary", "API definition", ...(g.commonMistakes || [])],
    },
    tool: g.relatedToolHref ? {
      href: g.relatedToolHref,
      title: g.relatedToolTitle || "Check your API contract with APIForge",
      buttonText: "Launch Tool",
    } : undefined,
  };
}

function convertExampleToItem(ex: RawExampleData): KnowledgeItem {
  const blocks: ContentBlock[] = [
    { type: "paragraph", text: ex.problemStatement },
    {
      type: "badExample",
      title: "Incorrect / Suboptimal Implementation",
      language: ex.badExample.language,
      code: ex.badExample.code,
      explanation: ex.badExample.explanation,
    },
    {
      type: "goodExample",
      title: "Production-Grade / Recommended OpenAPI Implementation",
      language: ex.goodExample.language,
      code: ex.goodExample.code,
      explanation: ex.goodExample.explanation,
    },
    {
      type: "checklist",
      title: "APIForge Automated Quality Checks",
      items: (ex.apiforgeChecks || []).map((c) => ({ text: c, done: true })),
    },
    { type: "relatedContent", slugs: ex.related },
  ];

  return {
    id: `example-${ex.slug}`,
    type: "example",
    slug: ex.slug,
    title: ex.title,
    description: ex.description,
    excerpt: ex.description,
    cluster: "openapi",
    category: (ex.category as ContentCategory) || "openapi",
    primaryIntent: "informational",
    audience: "backend-dev",
    difficulty: "intermediate",
    publishedAt: ex.publishedAt || "2026-09-15",
    updatedAt: ex.updatedAt || ex.publishedAt,
    author: CANONICAL_AUTHOR.id || "rishab",
    blocks,
    answerFirst: ex.description,
    faqs: ex.faqs || [],
    seo: {
      title: `${ex.title} — OpenAPI Example | APIForge`,
      description: ex.description,
      keywords: [ex.title, "OpenAPI Example", "Swagger Code Snippet"],
    },
    tool: {
      href: "/openapi-validator",
      title: "Validate your OpenAPI example in APIForge Workbench",
      buttonText: "Open in Validator",
    },
  };
}

function convertComparisonToItem(comp: RawComparisonData): KnowledgeItem {
  const blocks: ContentBlock[] = [
    {
      type: "callout",
      variant: "info",
      title: "Verdict Summary",
      text: comp.verdict,
    },
    {
      type: "paragraph",
      text: comp.description,
    },
    {
      type: "comparison",
      title: "Capability Breakdown",
      headers: ["Capability", "APIForge", comp.competitorName],
      rows: comp.featuresTable.map((f) => [f.feature, f.apiforge, f.competitor]),
    },
    ...comp.sections.flatMap((s): ContentBlock[] => [
      { type: "heading", level: 2, text: s.title },
      ...(s.description ? [{ type: "paragraph" as const, text: s.description }] : []),
      { type: "paragraph", text: `APIForge: ${s.apiforgeWay}. ${comp.competitorName}: ${s.competitorWay}.` },
    ]),
    ...(comp.sources ?? []).map((src): ContentBlock => ({
      type: "externalReference",
      title: src.title,
      url: src.url,
      source: src.source,
    })),
  ];

  return {
    id: `compare-${comp.slug}`,
    type: "comparison",
    slug: comp.slug,
    title: comp.title,
    description: comp.description,
    excerpt: comp.description,
    cluster: "developer-experience",
    category: "developer-tools",
    primaryIntent: "commercial",
    audience: "all-developers",
    difficulty: "intermediate",
    publishedAt: comp.publishedAt || "2026-09-20",
    updatedAt: comp.updatedAt || comp.publishedAt,
    author: CANONICAL_AUTHOR.id || "rishab",
    blocks,
    answerFirst: comp.verdict,
    faqs: comp.faqs || [],
    comparisonData: {
      slug: comp.slug,
      title: comp.title,
      description: comp.description,
      competitorName: comp.competitorName,
      heroSubtitle: comp.heroSubtitle || comp.description,
      verdict: comp.verdict,
      featuresTable: comp.featuresTable,
      sections: comp.sections.map((s) => ({ ...s, description: s.description || "" })),
      faqs: comp.faqs,
      sources: comp.sources,
      publishedAt: comp.publishedAt || "2026-09-20",
      updatedAt: comp.updatedAt || comp.publishedAt,
    },
    seo: {
      title: `${comp.title} — Developer Tool Comparison | APIForge`,
      description: comp.description,
      keywords: [`APIForge vs ${comp.competitorName}`, comp.competitorName, "API Tool Comparison"],
    },
    tool: {
      href: "/api-score",
      title: "Experience the APIForge Workbench Difference",
      buttonText: "Try APIForge Now",
    },
  };
}

const ADDITIONAL_CHECKLISTS: KnowledgeItem[] = [
  {
    id: "checklist-openapi-production",
    type: "checklist",
    slug: "openapi-production-checklist",
    title: "OpenAPI Production Readiness Checklist",
    description: "An 18-point checklist for an OpenAPI 3.0 or 3.1 spec before you publish it or generate a client: structure, operations, security and documentation.",
    cluster: "openapi",
    category: "openapi",
    primaryIntent: "informational",
    audience: "api-architect",
    difficulty: "intermediate",
    publishedAt: "2026-09-25",
    updatedAt: "2026-12-28",
    author: CANONICAL_AUTHOR.id || "rishab",
    answerFirst: "An OpenAPI spec is ready for production when it parses, every $ref resolves, each operation documents its success and error responses, security is declared and applied, and a real response has been checked against the schemas.",
    blocks: [
      {
        type: "paragraph",
        text: "Work through this list before you publish a spec, hand it to a client team or generate an SDK from it. The order matters. A file that does not parse makes every later check pointless, and a missing security block is harder to add once clients exist. A tool can check some of these points for you. The rest need somebody who knows the API.",
      },
      {
        type: "checklist",
        title: "1. File structure",
        items: [
          { text: "The `openapi`, `info` and `paths` fields are present, and `openapi` is a quoted version such as '3.0.3'", done: true },
          { text: "The file parses as YAML or JSON with no errors", done: true },
          { text: "Every `$ref` points to something that exists", done: true },
          { text: "`servers` lists the real base URLs, all of them HTTPS", done: true },
        ],
      },
      {
        type: "paragraph",
        text: "The [OpenAPI validator](/openapi-validator) covers parsing and references. It loads specs leniently, so add a schema-based linter such as Spectral in CI for strict conformance. The guide to [common OpenAPI errors](/guides/common-openapi-errors) explains the messages you are likely to meet.",
      },
      {
        type: "checklist",
        title: "2. Operations",
        items: [
          { text: "Each operation has a unique `operationId`, because code generators use it as a function name", done: true },
          { text: "Each operation documents its success response with a schema", done: true },
          { text: "Each operation documents the errors it can return, such as 400, 401, 404 and 500", done: true },
          { text: "Each path parameter is declared with `required: true`", done: true },
          { text: "Request bodies name their media type and list their required fields", done: true },
        ],
      },
      {
        type: "checklist",
        title: "3. Security",
        items: [
          { text: "The sign-in methods are defined under `components.securitySchemes`", done: true },
          { text: "A `security` block applies them, either to the whole file or to each operation", done: true },
          { text: "Public endpoints say so with `security: []`", done: true },
          { text: "Examples contain no real tokens, keys or customer data", done: true },
        ],
      },
      {
        type: "paragraph",
        text: "APIForge's score does not look at security, so a perfect score tells you nothing about this section. The [authentication example](/examples/openapi-authentication-example) has YAML you can copy.",
      },
      {
        type: "checklist",
        title: "4. Documentation and accuracy",
        items: [
          { text: "Each operation has a summary that says more than its path", done: true },
          { text: "Error responses share one schema", done: true },
          { text: "List endpoints document their page parameters and a maximum page size", done: true },
          { text: "Breaking changes have a new version, and old versions have an end date", done: true },
          { text: "At least one real response per endpoint has been compared with its schema", done: true },
        ],
      },
      {
        type: "paragraph",
        text: "The last point catches the most. A spec can pass every automated check and describe an API that no longer behaves that way. Send a request to each important endpoint from the [API testing](/api-testing) page and read the mismatches it reports.",
      },
    ],
    faqs: [
      {
        question: "How do I know if my OpenAPI spec is ready for production?",
        answer: "It parses without errors, all references resolve, every operation lists its success and error responses, security is declared, and real responses match the documented schemas. If one of those is missing, client teams will find it for you.",
      },
      {
        question: "Which of these checks can be automated?",
        answer: "Structure, references, unique operation IDs, declared responses and applied security can all be checked by a linter in CI. Whether summaries are useful and whether versions are managed well needs a person.",
      },
    ],
    tool: {
      href: "/openapi-validator",
      title: "Validate your OpenAPI spec against this production checklist",
      buttonText: "Run Automated Audit",
    },
    seo: {
      title: "OpenAPI Production Readiness Checklist — APIForge",
      description: "An 18-point checklist to audit an OpenAPI 3.0 or 3.1 spec before production.",
      keywords: ["OpenAPI Checklist", "OpenAPI audit", "API Production Readiness"],
    },
  },
];

const ADDITIONAL_REFERENCES: KnowledgeItem[] = [
  {
    id: "reference-http-status-codes",
    type: "reference",
    slug: "http-status-codes-reference",
    title: "HTTP Status Codes Reference for REST APIs",
    description: "The 20 HTTP status codes REST APIs use most, what each one means, when to return it, and how to choose between the pairs people mix up.",
    cluster: "http",
    category: "api-design",
    primaryIntent: "informational",
    audience: "backend-dev",
    difficulty: "beginner",
    publishedAt: "2026-09-26",
    updatedAt: "2026-12-28",
    author: CANONICAL_AUTHOR.id || "rishab",
    answerFirst: "The first digit tells you the outcome: 2xx means the request worked, 3xx points elsewhere, 4xx means the client should change the request, and 5xx means the server failed.",
    blocks: [
      {
        type: "paragraph",
        text: "These are the codes a REST API is likely to need. The full list is longer, and most of it belongs to browsers, proxies and special cases. Pick the most specific code that fits, then use it the same way on every endpoint.",
      },
      {
        type: "table",
        headers: ["Code", "Name", "When to use it"],
        rows: [
          ["200", "OK", "The request worked and the body holds the result"],
          ["201", "Created", "A POST created a resource; put its address in the Location header"],
          ["202", "Accepted", "The work was queued and is not finished"],
          ["204", "No Content", "The request worked and there is no body, common after DELETE"],
          ["301", "Moved Permanently", "The resource has a new address; clients may change POST to GET"],
          ["304", "Not Modified", "The client's cached copy is still good"],
          ["308", "Permanent Redirect", "Like 301, and the method must stay the same"],
          ["400", "Bad Request", "The server cannot process the request as sent"],
          ["401", "Unauthorized", "Credentials are missing or invalid"],
          ["403", "Forbidden", "The server knows the caller and refuses"],
          ["404", "Not Found", "No such resource, or the server will not say that it exists"],
          ["405", "Method Not Allowed", "The path exists and does not accept this method"],
          ["409", "Conflict", "The request clashes with the current state, such as a duplicate"],
          ["415", "Unsupported Media Type", "The body's Content-Type is not accepted"],
          ["422", "Unprocessable Content", "The body is well formed and its values break a rule"],
          ["429", "Too Many Requests", "The caller hit a rate limit; check Retry-After"],
          ["500", "Internal Server Error", "Something unexpected failed on the server"],
          ["502", "Bad Gateway", "A gateway got an invalid answer from the service behind it"],
          ["503", "Service Unavailable", "Overloaded or down for maintenance; often worth a retry"],
          ["504", "Gateway Timeout", "A gateway waited too long for the service behind it"],
        ],
      },
      {
        type: "paragraph",
        text: "Retry 429, 502, 503 and 504 after a pause, and follow the Retry-After header when there is one. Do not retry other 4xx codes, because the same request will fail in the same way. Be careful with POST after a timeout, since the first attempt may have worked. [Idempotency](/glossary/idempotency) explains how to make that safe.",
      },
      {
        type: "paragraph",
        text: "Document the codes in your spec. An OpenAPI operation that lists only 200 leaves client developers to discover the rest in production. APIForge's [API quality score](/api-score) gives 10 of its 100 points to operations that declare at least one error response. The [error handling guide](/guides/rest-api-error-handling) covers what to put in the body.",
      },
    ],
    faqs: [
      {
        question: "What is the difference between 401 and 403?",
        answer: "Return 401 when credentials are missing or invalid, so signing in could help. Return 403 when you know who the caller is and they are not allowed.",
      },
      {
        question: "Should a successful DELETE return 200 or 204?",
        answer: "Return 204 when there is nothing to send back. Return 200 if the response includes a body, such as the deleted item.",
      },
      {
        question: "When should an API return 409 instead of 400?",
        answer: "Use 409 when the request is fine on its own and clashes with the current state, such as creating a user whose email already exists. Use 400 when the request is wrong whatever the state.",
      },
    ],
    tool: {
      href: "/api-testing",
      title: "See the status codes your API really returns",
      buttonText: "Open API testing",
    },
    seo: {
      title: "HTTP Status Codes Quick Reference — APIForge",
      description: "Comprehensive developer reference table for HTTP status codes in RESTful APIs.",
      keywords: ["HTTP Status Codes", "REST API status codes", "HTTP 200 vs 201"],
    },
  },
];

const rawGuides = guideSources.map((item) => convertArticleToItem(item as RawArticleData));

const rawGlossary = [
  openapiGlossary,
  swaggerGlossary,
  restApiGlossary,
  jsonSchemaGlossary,
  apiContractGlossary,
  apiVersioningGlossary,
  idempotencyGlossary,
  paginationGlossary,
  rateLimitingGlossary,
  oauthGlossary,
  bearerTokenGlossary,
  httpStatusCodeGlossary,
  apiGatewayGlossary,
  schemaValidationGlossary,
  apiDocumentationGlossary,
].map((item) => convertGlossaryToItem(item as RawGlossaryData));

const rawExamples = [
  goodOpenapiExample,
  badOpenapiExample,
  openapiErrorResponseExample,
  openapiPaginationExample,
  openapiAuthenticationExample,
].map((item) => convertExampleToItem(item as RawExampleData));

const rawComparisons = [
  apiforgeVsSpectral,
  apiforgeVsSwaggerEditor,
  apiforgeVsPostman,
].map((item) => convertComparisonToItem(item as RawComparisonData));

export const contentRegistry = {
  guides: rawGuides,
  glossary: rawGlossary,
  examples: rawExamples,
  comparisons: rawComparisons,
  checklists: ADDITIONAL_CHECKLISTS,
  reference: ADDITIONAL_REFERENCES,

  get all(): KnowledgeItem[] {
    return [
      ...this.guides,
      ...this.glossary,
      ...this.examples,
      ...this.comparisons,
      ...this.checklists,
      ...this.reference,
    ];
  },
};

export function getKnowledgeItemBySlug(slug: string): KnowledgeItem | undefined {
  return contentRegistry.all.find((item) => item.slug === slug);
}

export function getRelatedContentGraph(currentSlug: string) {
  const currentItem = getKnowledgeItemBySlug(currentSlug);
  const allItems = contentRegistry.all.filter((item) => item.slug !== currentSlug);

  if (!currentItem) {
    return {
      guides: contentRegistry.guides.slice(0, 2),
      glossary: contentRegistry.glossary[0],
      example: contentRegistry.examples[0],
      tool: CLUSTERS_REGISTRY["openapi"],
    };
  }

  const scoredItems = allItems.map((item) => {
    let score = 0;
    if (item.cluster === currentItem.cluster) score += 40;
    if (item.category === currentItem.category) score += 20;
    if (item.primaryIntent === currentItem.primaryIntent) score += 10;

    const currentKeywords = currentItem.keywords || currentItem.tags || [];
    const itemKeywords = item.keywords || item.tags || [];

    for (const k of currentKeywords) {
      if (itemKeywords.some((ik) => ik.toLowerCase() === k.toLowerCase())) {
        score += 15;
      }
    }

    return { item, score };
  }).sort((a, b) => b.score - a.score);

  const relatedGuides = scoredItems
    .filter((x) => x.item.type === "guide")
    .slice(0, 2)
    .map((x) => x.item);

  const relatedGlossary = scoredItems.find((x) => x.item.type === "glossary")?.item || contentRegistry.glossary[0];
  const relatedExample = scoredItems.find((x) => x.item.type === "example" || x.item.type === "checklist")?.item || contentRegistry.examples[0];
  const clusterInfo = CLUSTERS_REGISTRY[currentItem.cluster] || CLUSTERS_REGISTRY["openapi"];

  return {
    guides: relatedGuides,
    glossary: relatedGlossary,
    example: relatedExample,
    tool: clusterInfo,
  };
}
