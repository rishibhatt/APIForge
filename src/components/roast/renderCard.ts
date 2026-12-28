import { MARK_PARTS, WORDMARK_PATH } from "@/constants/brand";
import type { RoastCardData } from "@/lib/roast/card";
import { TIER_LABELS } from "./labels";

export type CardFormat = "wide" | "square" | "story";

export const CARD_FORMATS: { id: CardFormat; label: string; use: string; w: number; h: number }[] = [
  { id: "wide", label: "Wide", use: "X, LinkedIn, Slack", w: 1200, h: 630 },
  { id: "square", label: "Square", use: "Feeds and group chats", w: 1080, h: 1080 },
  { id: "story", label: "Story", use: "Stories and status", w: 1080, h: 1920 },
];

const GROUND = "#211813";
const INK = "#fcfaf5";
const MUTED = "#e2d5c9";
const TEXT = "#1d1916";
const SOFT = "#544c45";

/** RoastCard at its natural size. */
const CARD_W = 344;
const CARD_H = 640;
const ORB_R = 136;
const ORB_Y = 112 + ORB_R;
/** Width of the mark and wordmark when the capitals are 15px tall. */
const BRAND_W = 113;
/** The colours of --band-ember in variables.css. */
const EMBERS: [number, string][] = [
  [0.18, "#f2f0ec"],
  [0.28, "#f7ede0"],
  [0.4, "#f8cfa7"],
  [0.51, "#f18e4a"],
  [0.59, "#bf511e"],
  [0.67, "#772d16"],
  [0.79, "#3a190f"],
  [1, "#190c07"],
];

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  lines.push(line);
  const kept = lines.slice(0, maxLines);
  if (lines.length > maxLines) kept[maxLines - 1] += "…";
  return kept.map((l) => fit(ctx, l, max));
}

/** Cuts one line to the width, for routes and titles with no spaces to wrap at. */
function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let cut = text.replace(/…$/, "");
  while (cut && ctx.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut}…`;
}

/** The mark and the wordmark. `cap` is the height of the capitals, `y` their baseline. */
function drawBrand(ctx: CanvasRenderingContext2D, x: number, y: number, cap: number) {
  const mark = (cap * 1.45) / 56;
  const word = cap / 70;
  const wordX = 56 * mark + cap * 0.55;
  ctx.save();
  ctx.fillStyle = INK;
  ctx.translate(x, y - cap / 2 - 32 * mark);
  ctx.scale(mark, mark);
  ctx.translate(-4, 0);
  ctx.fill(new Path2D(MARK_PARTS.join("")));
  ctx.restore();
  ctx.save();
  ctx.fillStyle = INK;
  ctx.translate(x + wordX, y);
  ctx.scale(word, word);
  ctx.fill(new Path2D(WORDMARK_PATH));
  ctx.restore();
}

/** Draws RoastCard centred on cx, cy, `height` tall. */
function drawCard(
  ctx: CanvasRenderingContext2D,
  data: RoastCardData,
  orb: HTMLImageElement | null,
  fonts: { serif: string; sans: string },
  { cx, cy, height }: { cx: number; cy: number; height: number },
) {
  const mid = CARD_W / 2;
  const middle = CARD_H / 2;
  const text = (line: string, y: number, font: string, color: string) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(fit(ctx, line, CARD_W - 48), mid, y);
  };
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(height / CARD_H, height / CARD_H);
  ctx.translate(-mid, -middle);
  ctx.textAlign = "center";

  ctx.beginPath();
  ctx.roundRect(0, 0, CARD_W, CARD_H, 32);
  ctx.shadowColor = "rgba(20, 8, 2, 0.45)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 22;
  const embers = ctx.createLinearGradient(0, 0, 0, CARD_H);
  for (const [at, color] of EMBERS) embers.addColorStop(at, color);
  ctx.fillStyle = embers;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.clip();

  if (orb) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(mid, ORB_Y, ORB_R, 0, Math.PI * 2);
    ctx.shadowColor = "rgba(84, 27, 10, 0.7)";
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 26;
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.clip();
    ctx.drawImage(orb, mid - ORB_R, ORB_Y - ORB_R, ORB_R * 2, ORB_R * 2);
    ctx.restore();
  }
  // --orb-haze in variables.css.
  const haze = ctx.createRadialGradient(mid, ORB_Y, 0, mid, ORB_Y, ORB_R * 0.84);
  for (const [at, alpha] of [[0.2, 0.72], [0.52, 0.5], [0.8, 0.16], [1, 0]] as const) haze.addColorStop(at, `rgba(255, 252, 246, ${alpha})`);
  ctx.fillStyle = haze;
  ctx.fillRect(mid - ORB_R, ORB_Y - ORB_R, ORB_R * 2, ORB_R * 2);

  ctx.font = `600 18px ${fonts.sans}`;
  const title = wrap(ctx, data.title, CARD_W - 48, 2);
  let y = title.length > 1 ? 42 : 54;
  for (const line of title) {
    text(line, y, `600 18px ${fonts.sans}`, TEXT);
    y += 24;
  }
  text(data.source, y, `400 14px ${fonts.sans}`, SOFT);
  text(String(data.score), ORB_Y + 20, `400 96px ${fonts.serif}`, TEXT);
  text(TIER_LABELS[data.tier], ORB_Y + 48, `600 16px ${fonts.sans}`, TEXT);
  ctx.font = `400 34px ${fonts.serif}`;
  const persona = wrap(ctx, data.persona, CARD_W - 48, 2);
  y = persona.length > 1 ? 442 : 454;
  for (const line of persona) {
    text(line, y, `400 34px ${fonts.serif}`, INK);
    y += 36;
  }
  ctx.font = `400 16px ${fonts.sans}`;
  for (const line of wrap(ctx, data.line, 240, 2)) {
    text(line, y, `400 16px ${fonts.sans}`, INK);
    y += 22;
  }
  drawBrand(ctx, mid - BRAND_W / 2, 586, 15);
  text("apiforge.info/roast-my-api", 612, `400 14px ${fonts.sans}`, INK);
  ctx.restore();
}

/** The share image: the roast card on the ember painting, with the verdict beside or above it. */
export async function renderCard(data: RoastCardData, format: CardFormat): Promise<HTMLCanvasElement> {
  const { w, h } = CARD_FORMATS.find((f) => f.id === format)!;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");

  const root = getComputedStyle(document.documentElement);
  const serif = root.getPropertyValue("--font-display").trim() || "Georgia, serif";
  const sans = getComputedStyle(document.body).fontFamily || "sans-serif";
  const [art, orb] = await Promise.all([
    loadImage("/images/home/ember.jpg"),
    loadImage("/images/home/orb.jpg"),
    ...[`400 40px ${serif}`, `400 14px ${sans}`, `500 14px ${sans}`, `600 20px ${sans}`].map((f) => document.fonts.load(f).catch(() => [])),
  ]);

  ctx.fillStyle = GROUND;
  ctx.fillRect(0, 0, w, h);
  if (art) {
    const k = Math.max(w / art.naturalWidth, h / art.naturalHeight);
    ctx.drawImage(art, (w - art.naturalWidth * k) / 2, (h - art.naturalHeight * k) / 2, art.naturalWidth * k, art.naturalHeight * k);
    ctx.globalAlpha = 0.66;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  const story = format === "story";
  const pad = format === "wide" ? 64 : 80;
  const column = { wide: 640, square: 440, story: w - pad * 2 }[format];

  drawBrand(ctx, pad, pad + 24, story ? 34 : 28);
  ctx.fillStyle = INK;

  const verdictSize = { wide: 72, square: 68, story: 96 }[format];
  const size = { wide: 25, square: 29, story: 36 }[format];
  ctx.font = `400 ${verdictSize}px ${serif}`;
  const verdict = wrap(ctx, data.verdict, column, format === "square" ? 5 : 3);
  ctx.font = `500 ${size}px ${sans}`;
  const roast = wrap(ctx, data.roast, column, format === "square" ? 8 : 5);

  // Beside the card the copy is centred on it; in a story it starts under the brand.
  const copyHeight = verdict.length * verdictSize * 1.06 + 20 + roast.length * size * 1.46;
  let y = (story ? 210 : (h - copyHeight) / 2) + verdictSize * 0.8;
  ctx.font = `400 ${verdictSize}px ${serif}`;
  for (const line of verdict) {
    ctx.fillText(line, pad, y);
    y += verdictSize * 1.06;
  }
  y += 20 - verdictSize * 0.8 + size;
  ctx.font = `500 ${size}px ${sans}`;
  ctx.fillStyle = MUTED;
  for (const line of roast) {
    ctx.fillText(line, pad, y);
    y += size * 1.46;
  }

  const top = y + 24;
  const bottom = h - 110;
  drawCard(
    ctx,
    data,
    orb ?? null,
    { serif, sans },
    {
      wide: { cx: w - 48 - 152, cy: h / 2, height: 566 },
      square: { cx: w - pad - 212, cy: h / 2, height: 790 },
      story: { cx: w / 2, cy: (top + bottom) / 2, height: bottom - top },
    }[format],
  );
  return canvas;
}

export async function cardBlob(data: RoastCardData, format: CardFormat): Promise<Blob> {
  const canvas = await renderCard(data, format);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not write the image"))), "image/png"),
  );
}
