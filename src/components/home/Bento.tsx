"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import AiOrb from "@/components/ai/AiOrb";
import ThinkingLine from "@/components/ai/ThinkingLine";
import { copyWithToast } from "@/components/ai/clipboard";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useSeen } from "@/hooks/useSeen";
import { useTabsPill } from "@/hooks/useTabsPill";
import { ANSWERS, AUTH, OUTPUTS, PAYLOADS } from "./data";
import { Tag } from "./Tag";
import s from "./Bento.module.css";

const CHECKS: [string, string][] = [
  ["name", "is a string"],
  ["photoUrls", "is an array"],
  ["status", "is in the enum"],
];

function RequestDemo() {
  const { ref, seen } = useSeen<HTMLDivElement>(0.6);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");

  // Sends itself once when it scrolls into view; after that the button is the visitor's.
  useEffect(() => {
    if (seen) setState("sending");
  }, [seen]);

  useEffect(() => {
    if (state !== "sending") return;
    const id = window.setTimeout(() => setState("done"), 900);
    return () => window.clearTimeout(id);
  }, [state]);

  return (
    <div ref={ref} className={s.card} data-state={state}>
      <div className={s.urlBar}>
        <Tag method="GET" />
        <code>/pet/1</code>
        <button type="button" onClick={() => setState("sending")} disabled={state === "sending"}>
          {state === "sending" ? "Sending" : "Send"}
        </button>
      </div>
      <ul className={s.checks}>
        <li>
          <b>200</b> example response
        </li>
        {CHECKS.map(([field, note]) => (
          <li key={field}>
            <code>{field}</code> {note}
          </li>
        ))}
      </ul>
    </div>
  );
}

function AssistantDemo() {
  const { ref, seen } = useSeen<HTMLDivElement>(0.6);
  const reduced = usePrefersReducedMotion();
  const [i, setI] = useState(0);
  /** Words on screen; -1 while thinking. */
  const [count, setCount] = useState(-1);
  const { question, answer } = ANSWERS[i]!;
  const words = answer.split(" ");
  const total = words.length;
  const thinking = count < 0;

  useEffect(() => {
    if (!seen) return;
    if (reduced) {
      setCount(total);
      return;
    }
    setCount(-1);
    let stream = 0;
    const wait = window.setTimeout(() => {
      stream = window.setInterval(() => setCount((n) => Math.min(n + 1, total)), 55);
    }, 1300);
    const stop = window.setTimeout(() => window.clearInterval(stream), 1300 + 55 * (total + 2));
    return () => {
      window.clearTimeout(wait);
      window.clearTimeout(stop);
      window.clearInterval(stream);
    };
  }, [seen, reduced, i, total]);

  return (
    <div ref={ref} className={s.chat}>
      <p className={s.asked} key={`q${i}`}>
        {question}
      </p>
      <div className={s.reply}>
        <AiOrb size={40} state={thinking ? "thinking" : count < total ? "streaming" : "idle"} />
        <div>
          {thinking ? (
            <p className={s.thinking}>
              <ThinkingLine text="Reading POST /pet" />
            </p>
          ) : null}
          <p className={s.answer}>
            {words.map((word, n) => {
              const [, before, code, after] = /^([^`]*)`([^`]+)`(.*)$/.exec(word) ?? [];
              return (
                <span key={`${i}-${n}`} data-on={n < count || undefined}>
                  {code ? (
                    <>
                      {before}
                      <code>{code}</code>
                      {after}
                    </>
                  ) : (
                    word
                  )}{" "}
                </span>
              );
            })}
          </p>
          <button
            type="button"
            className={s.copyAnswer}
            data-on={count >= total || undefined}
            onClick={() => void copyWithToast(answer.replace(/`/g, ""), "Answer")}
          >
            Copy
          </button>
        </div>
      </div>
      <div className={s.asks} role="group" aria-label="Example questions">
        {ANSWERS.map((a, n) => (
          <button key={a.question} type="button" aria-pressed={n === i} onClick={() => setI(n)}>
            {a.question}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The sliding pill picker, as in the workspace. */
function Picker<T extends string>({ label, options, value, onPick }: { label: string; options: readonly T[]; value: T; onPick: (v: T) => void }) {
  const { listRef, pillRef } = useTabsPill<HTMLDivElement>(value);
  return (
    <div ref={listRef} className={`t-tabs ${s.picker}`} role="group" aria-label={label}>
      <span ref={pillRef} className="t-tabs-pill" aria-hidden />
      {options.map((o) => (
        <button key={o} type="button" className="t-tab" aria-pressed={o === value} onClick={() => onPick(o)}>
          {o}
        </button>
      ))}
    </div>
  );
}

const MODES = ["Auto", "Browser", "Proxy"] as const;

function RouteDemo() {
  const { ref, seen } = useSeen<HTMLDivElement>(0.6);
  const [mode, setMode] = useState<(typeof MODES)[number]>("Auto");
  return (
    <div ref={ref} className={s.route}>
      <Picker label="How the request is sent" options={MODES} value={mode} onPick={setMode} />
      <svg key={mode} viewBox="0 0 340 150" data-mode={mode} data-play={seen || undefined} aria-hidden>
        <path className={s.wire} d="M92 36H248" />
        <path className={s.wire} d="M46 58V96a24 24 0 0 0 24 24h34M236 120h34a24 24 0 0 0 24-24V58" />
        {mode === "Proxy" ? null : (
          <>
            <path className={s.direct} d="M92 36H158" pathLength={1} />
            <path className={s.block} d="m164 30 12 12m0-12-12 12" />
          </>
        )}
        {mode === "Browser" ? null : (
          <path className={s.detour} d="M46 58V96a24 24 0 0 0 24 24H270a24 24 0 0 0 24-24V58" pathLength={1} />
        )}
        <g className={s.node}>
          <rect x="0.5" y="14.5" width="92" height="43" rx="10" />
          <text x="46" y="41">Browser</text>
          <rect x="247.5" y="14.5" width="92" height="43" rx="10" data-ok={mode !== "Browser" || undefined} />
          <text x="294" y="41">Your API</text>
          <rect x="104.5" y="98.5" width="131" height="43" rx="10" />
          <text x="170" y="125">APIForge proxy</text>
        </g>
      </svg>
      <p className={s.outcome} role="status">
        {mode === "Browser" ? "Blocked by CORS" : mode === "Proxy" ? "Always through the proxy" : "Blocked, then sent through the proxy"}
      </p>
    </div>
  );
}

function PayloadDemo() {
  const { ref, seen } = useSeen<HTMLDivElement>(0.6);
  const [fill, setFill] = useState(0);
  useEffect(() => {
    if (seen) setFill((n) => n || 1);
  }, [seen]);
  const values = fill ? PAYLOADS[(fill - 1) % PAYLOADS.length]! : null;
  return (
    <div ref={ref} className={s.payload}>
      <dl>
        {(["name", "status", "photoUrls"] as const).map((field, n) => (
          <div key={field}>
            <dt>{field}</dt>
            <dd key={fill} data-filled={values ? true : undefined} style={{ "--i": n } as CSSProperties}>
              {values ? values[field] : field === "photoUrls" ? "string[]" : "string"}
            </dd>
          </div>
        ))}
      </dl>
      <button type="button" className={s.small} onClick={() => setFill((n) => n + 1)}>
        {fill ? "Fill again" : "Fill"}
      </button>
    </div>
  );
}

function AuthDemo() {
  const [kind, setKind] = useState<keyof typeof AUTH>("Bearer");
  const { header, value } = AUTH[kind];
  return (
    <div className={s.auth}>
      <Picker label="Kind of credentials" options={Object.keys(AUTH) as (keyof typeof AUTH)[]} value={kind} onPick={setKind} />
      <p key={kind}>
        <span>{header}</span>
        <code>{value}</code>
      </p>
    </div>
  );
}

function DiscoveryDemo() {
  const { ref, seen } = useSeen<HTMLDivElement>(0.6);
  return (
    <div ref={ref} className={s.found} data-play={seen || undefined}>
      <p>
        <span>You paste</span>
        <code>petstore.swagger.io</code>
      </p>
      <p>
        <span>It opens</span>
        <code>
          petstore.swagger.io
          <wbr />
          /v2/swagger.json
        </code>
      </p>
    </div>
  );
}

function OutputDemo() {
  const [i, setI] = useState(0);
  const out = OUTPUTS[i]!;
  return (
    <div className={s.card}>
      <div className={s.outputBar}>
        {OUTPUTS.map((o, n) => (
          <button key={o.name} type="button" aria-pressed={n === i} onClick={() => setI(n)}>
            {o.name}
          </button>
        ))}
        <button type="button" className={s.copy} onClick={() => void copyWithToast(out.code, out.name)}>
          Copy
        </button>
      </div>
      <pre className={s.code} key={i} tabIndex={0} aria-label={`${out.name} example`}>
        {out.code}
      </pre>
    </div>
  );
}

function Tile({ size, title, text, art, children }: { size: "wide" | "half" | "third"; title: string; text: string; art?: string; children: ReactNode }) {
  return (
    <article className={s.tile} data-size={size}>
      <div className={s.pic} data-art={art ? true : undefined}>
        {art ? <Image src={art} alt="" fill sizes="(min-width: 1080px) 58vw, 100vw" /> : null}
        {children}
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
    </article>
  );
}

export default function Bento() {
  return (
    <section className={s.section} id="features" aria-labelledby="features-heading">
      <div className={s.head}>
        <h2 id="features-heading">Everything you need to call an endpoint</h2>
        <p>Open one, then send it, check it, ask about it and take the code.</p>
      </div>
      <div className={s.grid}>
        <Tile
          size="wide"
          art="/images/home/sky.jpg"
          title="Send a real request"
          text="Call the live API from your browser. Each response is checked against the schema, so you see which field is wrong."
        >
          <RequestDemo />
        </Tile>
        <Tile size="half" title="Ask instead of scrolling" text="The assistant reads the endpoint you have open and answers from its spec.">
          <AssistantDemo />
        </Tile>
        <Tile size="third" title="Get past CORS errors" text="If the browser blocks a call, APIForge retries it through its proxy.">
          <RouteDemo />
        </Tile>
        <Tile size="third" title="Fill the body in one click" text="The values fit the schema, so you can send it and edit from there.">
          <PayloadDemo />
        </Tile>
        <Tile size="third" title="Test private endpoints" text="Add a token, a password or an API key and it goes out with the request.">
          <AuthDemo />
        </Tile>
        <Tile size="half" title="Start from the docs page" text="No spec URL to hand? Paste the Swagger UI address and APIForge looks for the spec.">
          <DiscoveryDemo />
        </Tile>
        <Tile
          size="wide"
          art="/images/home/clay.jpg"
          title="Take the code with you"
          text="Copy TypeScript interfaces into your project, or a ready prompt into your AI editor."
        >
          <OutputDemo />
        </Tile>
      </div>
    </section>
  );
}
