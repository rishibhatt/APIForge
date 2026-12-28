import type { CSSProperties, ReactNode } from "react";
import type { ImageResponse } from "next/og";
import { OG_EMBER, OG_ORB, OG_SKY } from "@/lib/seo/ogArt";
import { markSvg } from "@/constants/brand";
import { EXAMPLE_CARDS } from "@/lib/roast/card";
import { TIER_LABELS, tierFromScore } from "@/components/roast/labels";

type ImageResponseOptions = NonNullable<ConstructorParameters<typeof ImageResponse>[1]>;

export const OG_SIZE = { width: 1200, height: 630 };
const OG_SUBLINE = "Free online OpenAPI and Swagger validator, API tester, and 0–100 quality score.";
export const OG_DEFAULT_TITLE = "Parse, test, and grade any OpenAPI or Swagger spec";
export const OG_ALT = `APIForge: ${OG_DEFAULT_TITLE}`;

const ROAST_DEFAULT_TITLE = "Ship it. We'll judge it.";
const ROAST_SUBLINE = "Paste an OpenAPI spec. Get a score, a roast and a card to post.";
export const ROAST_ALT = "APIForge Roast My API: paste an OpenAPI spec, get a score, a roast and a card to post";

const SANS = "Hanken, sans-serif";
const SERIF = "Newsreader, serif";
const INK = "#26221e";
const PAPER = "#fcfaf5";
const MAX_TITLE = 110;

/* ---------- Fonts (best effort, never throws) ---------- */

type OgFonts = NonNullable<ImageResponseOptions["fonts"]>;
let fontsPromise: Promise<OgFonts | undefined> | undefined;

async function fetchFonts(): Promise<OgFonts | undefined> {
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 2500);
    try {
      // No browser user agent => Google serves TrueType, which Satori can parse (it cannot read woff2).
      const css = await (
        await fetch("https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@500;600&family=Newsreader:opsz,wght@6..72,400", {
          signal: ctl.signal,
        })
      ).text();
      const blocks = css.match(/@font-face\s*{[^}]+}/g) ?? [];
      const out: OgFonts = [];
      for (const block of blocks) {
        const family = block.includes("Newsreader") ? "Newsreader" : "Hanken";
        const weight = Number(/font-weight:\s*(\d+)/.exec(block)?.[1]);
        const url = /src:\s*url\(([^)]+)\)/.exec(block)?.[1];
        if (!weight || !url) continue;
        const res = await fetch(url.replace(/['"]/g, ""), { signal: ctl.signal });
        if (!res.ok) continue;
        out.push({
          name: family,
          data: await res.arrayBuffer(),
          weight: weight as 400 | 500 | 600,
          style: "normal",
        });
      }
      return out.length ? out : undefined;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return undefined;
  }
}

/** ImageResponse options with the site fonts when reachable, plain sans-serif otherwise. */
export async function ogImageOptions(extra: ImageResponseOptions = {}): Promise<ImageResponseOptions> {
  fontsPromise ??= fetchFonts();
  const fonts = await fontsPromise;
  if (!fonts) fontsPromise = undefined; // retry on a later request
  return { ...OG_SIZE, ...(fonts ? { fonts } : {}), ...extra };
}

/* ---------- Helpers ---------- */

function clampOgTitle(title: string, max = MAX_TITLE): string {
  const t = title.trim().replace(/\s+/g, " ");
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > max * 0.55 ? lastSpace : cut.length)}…`;
}

function titleSize(len: number): number {
  if (len <= 40) return 92;
  if (len <= 60) return 80;
  if (len <= 80) return 68;
  return 58;
}

const BALANCE = { textWrap: "balance" } as CSSProperties;

/** Shared frame: a site painting, the wordmark, one serif headline and the address. */
function Card({
  art,
  color,
  veil,
  tag,
  address,
  aside,
  children,
}: {
  art: string;
  color: string;
  veil: string;
  tag?: string;
  address: string;
  /** Drawn over the right side; the copy keeps to the left. */
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div style={{ height: "100%", width: "100%", display: "flex", position: "relative", fontFamily: SANS, color }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art} alt="" width={1200} height={900} style={{ position: "absolute", top: 0, left: 0, objectFit: "cover" }} />
      <div style={{ position: "absolute", top: 0, left: 0, width: "1200px", height: "630px", display: "flex", backgroundImage: veil }} />
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 72px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "28px", fontWeight: 600 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px", fontSize: "34px", letterSpacing: "-0.02em" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`data:image/svg+xml;base64,${btoa(markSvg(color))}`} alt="" width={48} height={48} />
            APIForge
          </div>
          {tag ? <span>{tag}</span> : null}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "24px", maxWidth: aside ? "620px" : "1040px" }}>{children}</div>
        <span style={{ fontSize: "24px", fontWeight: 500 }}>{address}</span>
      </div>
      {aside}
    </div>
  );
}

function Headline({ size, children }: { size: number; children: string }) {
  return (
    <div
      style={{
        display: "flex",
        fontFamily: SERIF,
        fontSize: `${size}px`,
        fontWeight: 400,
        lineHeight: 1.04,
        letterSpacing: "-0.03em",
        ...BALANCE,
      }}
    >
      {children}
    </div>
  );
}

const subline: CSSProperties = { display: "flex", fontSize: "29px", fontWeight: 500, lineHeight: 1.4, maxWidth: "900px" };

/** 1200x630 social card for every page. Rendered by opengraph-image, twitter-image and /api/og. */
export function OgCard({ title, label }: { title: string; label?: string }) {
  const text = clampOgTitle(title);
  return (
    <Card
      art={OG_SKY}
      color={INK}
      veil="linear-gradient(90deg, rgba(252,250,245,0.72), rgba(252,250,245,0.28))"
      tag={label}
      address="apiforge.info"
    >
      <Headline size={titleSize(text.length)}>{text}</Headline>
      <div style={subline}>{OG_SUBLINE}</div>
    </Card>
  );
}

export interface RoastOgCardProps {
  /** Shared-report variant: score out of 100. */
  score?: number;
  /** Shared-report variant: verdict used as the headline. */
  verdict?: string;
  /** Shared-report variant: name of the roasted API. */
  apiTitle?: string;
  /** Shared-report variant: the two lines under the score. */
  persona?: string;
  line?: string;
}

/** RoastCard, drawn with what Satori supports. */
function OgRoastCard({ title, score, persona, line }: { title: string; score: number; persona?: string; line?: string }) {
  const layer: CSSProperties = { position: "absolute", display: "flex", left: 0, width: "304px", justifyContent: "center", textAlign: "center" };
  return (
    <div
      style={{
        position: "absolute",
        top: "32px",
        right: "56px",
        width: "304px",
        height: "566px",
        display: "flex",
        overflow: "hidden",
        borderRadius: "30px",
        fontSize: "17px",
        fontWeight: 500,
        color: INK,
        backgroundImage: "linear-gradient(180deg, #f2f0ec 18%, #f7ede0 28%, #f8cfa7 40%, #f18e4a 51%, #bf511e 59%, #772d16 67%, #3a190f 79%, #190c07 100%)",
      }}
    >
      <div style={{ ...layer, top: title.length > 28 ? "22px" : "36px", padding: "0 20px", fontSize: "20px", fontWeight: 600, lineHeight: 1.3 }}>{title}</div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={OG_ORB}
        alt=""
        width={240}
        height={240}
        style={{ position: "absolute", top: "96px", left: "32px", borderRadius: "120px", boxShadow: "0 26px 44px rgba(84, 27, 10, 0.6)" }}
      />
      <div
        style={{
          position: "absolute",
          top: "116px",
          left: "52px",
          width: "200px",
          height: "200px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundImage:
            "radial-gradient(circle at 50% 50%, rgba(255,252,246,0.72) 14%, rgba(255,252,246,0.5) 36%, rgba(255,252,246,0.16) 56%, rgba(255,252,246,0) 70%)",
        }}
      >
        <span style={{ fontFamily: SERIF, fontSize: "88px", fontWeight: 400, lineHeight: 0.9, letterSpacing: "-0.045em" }}>{score}</span>
        <span>{TIER_LABELS[tierFromScore(score)]}</span>
      </div>
      <div style={{ ...layer, top: "384px", flexDirection: "column", alignItems: "center", gap: "8px", padding: "0 18px", color: PAPER }}>
        <span style={{ fontFamily: SERIF, fontSize: "32px", fontWeight: 400, lineHeight: 1.06, letterSpacing: "-0.02em", ...BALANCE }}>{persona}</span>
        <span style={BALANCE}>{line}</span>
      </div>
    </div>
  );
}

export function RoastOgCard({ score, verdict, apiTitle, persona, line }: RoastOgCardProps) {
  const isReport = typeof score === "number" && Number.isFinite(score);
  const headline = isReport ? clampOgTitle(verdict || "Roasted", 60) : ROAST_DEFAULT_TITLE;
  const sample = EXAMPLE_CARDS[0]!;
  return (
    <Card
      art={OG_EMBER}
      color={PAPER}
      veil="linear-gradient(90deg, rgba(38,24,16,0.86), rgba(38,24,16,0.62))"
      address="apiforge.info/roast-my-api"
      aside={
        isReport ? (
          <OgRoastCard
            title={clampOgTitle(apiTitle || "Untitled API", 48)}
            score={Math.max(0, Math.min(100, Math.round(score)))}
            persona={persona}
            line={line}
          />
        ) : (
          <OgRoastCard title="Example API" score={sample.score} persona={sample.persona} line={sample.line} />
        )
      }
    >
      <Headline size={headline.length > 36 ? 64 : headline.length > 20 ? 84 : 100}>{headline}</Headline>
      <div style={{ ...subline, maxWidth: "560px" }}>{isReport ? "Think yours scores higher? Roast it." : ROAST_SUBLINE}</div>
    </Card>
  );
}
