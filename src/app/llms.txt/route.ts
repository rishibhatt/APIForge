import { contentRegistry } from "@/content/registry";
import type { KnowledgeItem } from "@/content/types";
import { TYPE_PATHS } from "@/components/content/labels";
import { SITE_URL } from "@/lib/seo/metadata";
import { HOME_FAQS } from "@/lib/support/faq";

export const dynamic = "force-static";

const TOOLS = [
  ["Workspace", "/", "Open a spec, send requests, check responses against the schema, copy TypeScript types and AI prompts"],
  ["API testing", "/api-testing", "Send requests from the browser, with a server fallback when CORS blocks them"],
  ["OpenAPI validator", "/openapi-validator", "Check that an OpenAPI 3.0 or 3.1 file parses and its references resolve"],
  ["Swagger validator", "/swagger-validator", "The same check for Swagger 2.0 files"],
  ["API quality score", "/api-score", "Rule-based design score from 0 to 100"],
  ["API quality checker", "/api-quality-checker", "The design faults behind the score, listed by route"],
  ["Roast My API", "/roast-my-api", "The same score with a shareable, less polite review"],
];

const section = (title: string, items: KnowledgeItem[]) =>
  `## ${title}\n\n${items.map((i) => `- [${i.title}](${SITE_URL}${TYPE_PATHS[i.type]}/${i.slug}): ${i.description}`).join("\n")}`;

/** Site summary for AI agents (llmstxt.org), built from the same data as the pages. */
export function GET() {
  const body = [
    `# APIForge\n\n> ${HOME_FAQS[0]!.answer}`,
    `## Tools\n\n${TOOLS.map(([name, path, what]) => `- [${name}](${SITE_URL}${path}): ${what}`).join("\n")}`,
    `## Questions and answers\n\n${HOME_FAQS.slice(1).map((f) => `### ${f.question}\n\n${f.answer}`).join("\n\n")}`,
    section("Guides", contentRegistry.guides),
    section("Comparisons", contentRegistry.comparisons),
    section("Examples", contentRegistry.examples),
    section("Checklists and reference", [...contentRegistry.checklists, ...contentRegistry.reference]),
    section("Glossary", contentRegistry.glossary),
    `## Project\n\n- [Source code, MIT license](https://github.com/rishibhatt/APIForge)\n- [About](${SITE_URL}/about)\n- [AI limits and support](${SITE_URL}/support)`,
  ].join("\n\n");
  return new Response(`${body}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
