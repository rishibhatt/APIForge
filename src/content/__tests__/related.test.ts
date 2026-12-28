import assert from "node:assert/strict";
import { test } from "node:test";
import { contentRegistry, getKnowledgeItemBySlug } from "@/content/registry";
import { GET } from "@/app/llms.txt/route";

test("every related slug points to a page, and never to itself", () => {
  for (const item of contentRegistry.all) {
    for (const block of item.blocks) {
      if (block.type !== "relatedContent") continue;
      for (const slug of block.slugs) {
        assert.notEqual(slug, item.slug);
        assert.ok(getKnowledgeItemBySlug(slug), `${item.slug} links to missing ${slug}`);
      }
    }
  }
});

test("every content page has at least one FAQ", () => {
  for (const item of contentRegistry.all) assert.ok(item.faqs?.length, item.slug);
});

test("llms.txt lists every content page", async () => {
  const text = await GET().text();
  for (const item of contentRegistry.all) assert.ok(text.includes(`/${item.slug})`), item.slug);
});
