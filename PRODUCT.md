# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Frontend and backend developers, weighted equally (confirmed 2026-10-03). They have an OpenAPI 3 or Swagger 2 source (a raw JSON/YAML URL, a hosted Swagger UI page, or a file) and want to understand, exercise, and judge that API from one browser tab, with no install and no account.

- Frontend devs: need typed clients, realistic payloads, and a way to hit staging/local APIs without CORS fights; feed exact contracts to AI coding assistants.
- Backend / API owners: need a quality score, design-rule violations, and contract drift checks.

## Product Purpose

APIForge turns a spec URL into a live workspace: browse and filter operations, run requests (browser, proxy, or auto fallback), validate responses against the schema, score API design 0–100 across seven pillars with an auto-fix preview, and build TypeScript types from the schema, and write IDE prompts and payloads with AI. Success: a developer goes from pasted URL to a validated request in minutes.

## Positioning

One free browser tab that does what usually takes Swagger UI + Postman + a linter + a type generator: parse, run, score, fix-preview, and generate, all scoped to the endpoint in front of you. Deterministic scoring (not AI opinion) backs the quality number.

## Operating Context

- Entry: landing page URL field or sample specs (Swagger Petstore, Fake REST API).
- Workspace: sidebar of collections/endpoints, endpoint panel with Run API / TypeScript / AI Prompt tabs, parameters + AI payload rail, quality score modal, floating AI assistant, status footer.
- Roast My API: a witty review of a spec made to be shared. The result is a tall card (score, tier, most repeated offence) with a verdict, a meme clip, one-tap posting, images in three sizes and a challenge link. Shared links carry a signed copy of the report, so they outlive the server instance.
- Content: guides, glossary, comparisons, examples, checklists, reference — SEO/AEO-driven reading surfaces.
- Copy or download: TypeScript, IDE prompts, analysis and auto-fix JSON. There is no test-suite generator and no cURL or Postman export.

## Capabilities and Constraints

- Next.js 14 App Router, React 18, Zustand, CSS Modules with tokens in `src/styles/variables.css`; copy in `src/locales/en.json`.
- AI through a chain of free-tier models on Groq and OpenRouter, 40 requests per visitor per 5 hours. TypeScript (types only) and the IDE prompt are built by code from the schema when the visitor presses Generate, so they use no AI request. Proxy has SSRF protection; localhost/private networks optionally allowed.
- No accounts, no pricing, no team features yet (roadmap only: mock server, Postman sync, diff analyzer, CLI, OAuth flows, team workspaces). Never present roadmap items as shipped.

## Brand Commitments

- Name: APIForge.
- Visual direction (user decision, 2026-12-28; supersedes 2026-10-06): calm developer SaaS on warm paper, painted sky and ember art, near-black ink, serif display headings. No violet, no neon, no playful colour blocks. See `DESIGN.md`.
- The workspace and Roast default to dark, with a toggle; the marketing and reading pages default to light (user decision, 2026-12-29). Dark is first-class, not an inversion.
- Logo: two parts that fit with an even slanted gap, reading A and F. `src/constants/brand.ts` holds the path; `src/app/icon.svg` and `public/images/logo-mark.svg` use the same artwork.
- Free and open-source (MIT); support via an in-app Support modal.

## Evidence on Hand

- No product screenshots on the landing page (removed 2026-10-07 at the user's request); the hero is text plus the paste field.
- Author: Rishab Bhatt (`public/images/RishabPFP.png`), GitHub/LinkedIn/X links in the footer.
- No testimonials, user counts, customer logos, benchmarks, or uptime figures exist. Do not invent them.

## Product Principles

1. Paste a URL, get value: the first action is always the spec URL field.
2. Show the real tool, not claims about it.
3. Deterministic before generative: scores and validations are rule-based; AI assists.
4. Dense but calm in the workspace; it is a work tool used for long sessions.
5. Honest scope: free, no sign-up, roadmap labeled as roadmap.
