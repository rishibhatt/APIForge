import { AI_REQUEST_LIMIT } from "@/lib/ai/usage-types";

export interface SupportFaq {
  question: string;
  answer: string;
}

export const SUPPORT_FAQS: SupportFaq[] = [
  {
    question: "Why is there an AI limit?",
    answer:
      `The AI features run on free-tier language models, and free tiers cap how many requests a service can send. Each visitor gets ${AI_REQUEST_LIMIT} AI requests per rolling 5 hours across the assistant, the payload generator and the schema explanations. TypeScript types and AI prompts are built from the spec by code, so they do not count. The cap keeps one person from using up the shared allowance for everyone else.`,
  },
  {
    question: "Why can AI answers be wrong?",
    answer:
      "The models behind the free tier are smaller and slower under load than frontier models. They can miss edge cases in a schema, invent details that look right, or refuse a request. Check generated payloads and answers against the real API before you rely on them.",
  },
  {
    question: "Will the limits go up?",
    answer:
      "Higher limits cost money, so they depend on funding. Support pays for access to more accurate models, higher limits and faster responses. There is no date or target for any of that, and the current limit stays until the cost of raising it is covered.",
  },
  {
    question: "Is my spec stored?",
    answer:
      "When you use an AI feature, the relevant part of your spec is sent to the model provider (Groq or OpenRouter today) to produce the answer. The APIForge server keeps request metadata such as the feature used, the model, latency and errors. It does not write your spec text to a database. Do not paste specs you are not allowed to share with a third-party model.",
  },
  {
    question: "Can I self-host and use my own key?",
    answer:
      "Yes. APIForge is open source. Clone the repo, copy .env.local.example to .env.local, and set GROQ_API_KEY to your own Groq key. Your key sets your own limits, and the model can be changed with the optional GROQ_MODEL variable.",
  },
  {
    question: "How do I report a bad answer?",
    answer:
      "Open an issue on GitHub with the feature you used, the spec or a trimmed version of it, and what the model got wrong. A wrong answer caused by a missing rule is often fixable in the prompt or in the rule-based checks, which do not use the AI quota.",
  },
];

export const HOME_FAQS: SupportFaq[] = [
  {
    question: "What is APIForge?",
    answer:
      "APIForge is a free, open source workspace for OpenAPI and Swagger specs that runs in the browser. Paste a spec link and it lists every endpoint. From there you can send real requests, check each response against the schema, score the API design from 0 to 100 and copy TypeScript types.",
  },
  {
    question: "How do I test an API from a Swagger link?",
    answer:
      "Paste the link into the field on the APIForge home page. It can be a raw JSON or YAML file or a Swagger UI page. Pick an endpoint, fill in its parameters and auth, and press Send. The status, headers, body and timing appear next to the request, along with any mismatch between the response and the schema.",
  },
  {
    question: "Why does a request work here when my browser blocks it with a CORS error?",
    answer:
      "Browsers hide a response unless the API sends headers that allow the page asking for it. In Auto mode APIForge tries the browser first. If that call fails with a CORS or network error, it sends the same request from its own server, where CORS does not apply.",
  },
  {
    question: "Can I use it instead of Postman?",
    answer:
      "Yes, if your requests come from an OpenAPI or Swagger spec and you want to send them without installing anything or signing in. Keep Postman for saved collections, test scripts, scheduled monitors and team workspaces. APIForge has none of those today.",
  },
  {
    question: "Can I test an API on localhost?",
    answer:
      "Yes, in Browser mode. The request leaves from your own machine, so your API has to send CORS headers that allow this site. The spec itself is fetched by the APIForge server, so its link must be reachable from the internet.",
  },
  {
    question: "How is the API score worked out?",
    answer:
      "Seven fixed rules add up to 100 points: naming 20, HTTP semantics 20, structure 15, consistency 15, versioning 10, error handling 10 and documentation 10. No AI is involved, so the same spec always gets the same score. The score covers design. It does not test security or prove the file is valid OpenAPI.",
  },
  {
    question: "Is my spec stored or sent to an AI model?",
    answer:
      "The server fetches and parses your spec, returns the endpoints to your browser and does not save the file. Only the AI tools send anything to a model. They send the part of the spec you are asking about to Groq or OpenRouter. TypeScript types, the score and test requests use no AI.",
  },
  {
    question: "Is it free, and what are the limits?",
    answer: `Everything is free, under the MIT license, with no account. The AI tools run on free models, so each visitor gets ${AI_REQUEST_LIMIT} AI requests per 5 hours. Parsing, scoring and TypeScript types do not count toward that. Requests sent through the APIForge server are capped at 60 per minute.`,
  },
];

export const ROAST_FAQS: SupportFaq[] = [
  {
    question: "What is Roast My API?",
    answer:
      "Roast My API is a free review of an OpenAPI or Swagger spec, written as a joke about your real endpoints. You get a design score from 0 to 100, a name for its worst habit, the first three fixes with a route for each, and images to post.",
  },
  {
    question: "Does AI decide the score?",
    answer:
      "No. The score, the name and the fixes come from seven fixed rules, so the same spec always scores the same. AI only writes the roast text and the caption. If the model is busy, a rule-based roast takes its place.",
  },
  {
    question: "Can I roast a private spec?",
    answer:
      "You can upload a JSON or YAML file up to 10 MB, or paste a link the APIForge server can reach. The API title and the paths with problems can go to an AI model to write the roast, and they appear in the report. Leave out any spec you may not share.",
  },
  {
    question: "Who can see my roast?",
    answer:
      "Anyone with the link. Reports are not listed on the site and search engines are told not to index them. The link carries the report inside it, so treat a shared link as public.",
  },
  {
    question: "What is a good score?",
    answer:
      "A score of 100 means none of the seven rules found a problem. There is no industry benchmark behind the number. The public Swagger Petstore scores 86, which gives you something to beat.",
  },
];
