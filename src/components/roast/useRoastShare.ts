"use client";

import { useCallback, useEffect, useMemo, useState, type RefObject } from "react";
import type { SanitizedRoastReport } from "@/lib/roast/types";
import { cardOf } from "@/lib/roast/card";
import { toast } from "@/components/providers/Toaster/toast";
import { TIER_LABELS } from "./labels";
import { cardBlob, type CardFormat } from "./renderCard";

const FALLBACK_ORIGIN = "https://apiforge.info";

export type CopyKey = "link" | "markdown" | "html" | "url" | "post" | "challenge" | "image";
export type ShareTone = "roast" | "brag" | "dev";

export const SHARE_TONES: { id: ShareTone; label: string }[] = [
  { id: "roast", label: "Roast me" },
  { id: "brag", label: "Humble brag" },
  { id: "dev", label: "Dev to dev" },
];

/** X counts every URL as 23 characters, whatever its real length. */
const X_URL_LENGTH = 23;
export const X_LIMIT = 280;

/** Strip the backticks the roast copy uses for inline code. */
function plainRoast(text: string): string {
  return text.replace(/`([^`]+)`/g, "$1");
}

function firstSentence(text: string, max = 150): string {
  const plain = plainRoast(text);
  const m = plain.match(/^.+?[.!?](\s|$)/);
  const s = (m ? m[0] : plain).trim();
  return s.length > max ? `${s.slice(0, max - 1).trim()}…` : s;
}

function clip(text: string, max: number): string {
  const t = text.trim();
  return t.length > max ? `${t.slice(0, max - 1).trim()}…` : t;
}

export interface DraftFacts {
  title: string;
  score: number;
  tier: string;
  verdict: string;
  findings: number;
  /** "POST /pet": the first representative endpoint of the top pattern, when there is one. */
  topPath?: string;
  /** One sentence naming the top pattern. */
  topIssue?: string;
}

/** The post body without the report URL (X takes the URL separately; other targets append it). */
function buildPostDraft(tone: ShareTone, f: DraftFacts): string {
  const t = clip(f.title, 40);
  const n = `${f.findings} ${f.findings === 1 ? "finding" : "findings"}`;
  const verdict = clip(f.verdict.replace(/\s+/g, " "), 90);

  const worst = f.topPath ? `, worst on ${f.topPath}` : "";

  if (tone === "brag") {
    const close = f.score >= 85 ? "I'll take it." : "Better to hear it from a linter than from a customer.";
    return `${t} got ${f.score}/100 on Roast My API. ${n}${worst}. ${close}\n\nScore yours:`;
  }

  if (tone === "dev") {
    const issue = f.topIssue ? ` Top pattern: ${clip(f.topIssue, 110)}` : "";
    return `Linted the ${t} spec: ${f.score}/100, ${n}.${issue}\n\nWorth running yours before the next release. #OpenAPI #APIDesign`;
  }

  return `I had ${t} roasted. ${f.score}/100, filed under "${f.tier}".\n\n"${verdict}"\n\n${n}${worst}. Your turn:`;
}

/** Characters X will count for this draft: text, a space, and the 23-character URL. */
export function xLength(draft: string): number {
  return draft.length + 1 + X_URL_LENGTH;
}

function selectAll(el: HTMLElement | null) {
  if (!el) return;
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    el.focus();
    el.select();
    return;
  }
  const sel = window.getSelection();
  if (!sel) return;
  const range = document.createRange();
  range.selectNodeContents(el);
  sel.removeAllRanges();
  sel.addRange(range);
}

export interface CopyOptions {
  key?: CopyKey;
  /** Toast title on success. */
  title?: string;
  description?: string;
  /** On failure the text is selected in this element so the user can copy by hand. */
  fallback?: RefObject<HTMLElement | null>;
}

export function useRoastShare(report: SanitizedRoastReport) {
  const [origin, setOrigin] = useState(FALLBACK_ORIGIN);
  const [copied, setCopied] = useState<CopyKey | null>(null);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
    setCanNativeShare(typeof navigator.share === "function");
  }, []);

  const { summary } = report;
  const card = useMemo(() => cardOf(report), [report]);
  const token = report.shareToken ? `?r=${report.shareToken}` : "";
  const reportUrl = `${origin}/roast/${report.id}${token}`;
  const badgeUrl = `${origin}/api/roast/badge/${report.id}${token}`;
  const markdown = `[![APIForge score](${badgeUrl})](${reportUrl})`;
  const html = `<a href="${reportUrl}"><img src="${badgeUrl}" alt="APIForge score" /></a>`;
  const tier = TIER_LABELS[summary.statusTier] ?? summary.statusTier;

  const top = summary.topPatterns?.[0];
  const facts: DraftFacts = {
    title: report.title,
    score: report.score,
    tier,
    verdict: summary.verdict,
    findings: summary.totalFindings,
    topPath: top?.representativeEndpoints?.[0],
    topIssue: top?.technicalExplanation ? firstSentence(top.technicalExplanation, 110) : undefined,
  };
  const draftFor = (tone: ShareTone) => buildPostDraft(tone, facts);

  // CONTRACT with the /roast-my-api entry page: `beat` is 0-100, `from` is the title (max 60 chars).
  const challengeUrl = `${origin}/roast-my-api?beat=${report.score}&from=${encodeURIComponent(report.title.slice(0, 60))}`;
  const challengeMessage = `I got ${report.score}/100 on Roast My API (${summary.verdict}). Beat it:`;
  const challengeText = `${challengeMessage} ${challengeUrl}`;

  const copy = useCallback(async (text: string, opts: CopyOptions = {}): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      selectAll(opts.fallback?.current ?? null);
      toast.error("Couldn't copy", {
        description: opts.fallback?.current
          ? "Your browser blocked the clipboard. The text is selected: press Ctrl+C (Cmd+C on Mac)."
          : "Your browser blocked the clipboard. Select the text and copy it by hand.",
        id: "roast-copy-error",
      });
      return false;
    }
    const key = opts.key;
    if (key) {
      setCopied(key);
      window.setTimeout(() => setCopied((k) => (k === key ? null : k)), 2000);
    }
    toast.success(opts.title ?? "Copied", { description: opts.description, id: `roast-copy-${key ?? "x"}` });
    return true;
  }, []);

  const shareX = useCallback(
    (text: string, url: string = reportUrl) => {
      const intent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
      window.open(intent, "_blank", "noopener,noreferrer");
    },
    [reportUrl],
  );

  /**
   * LinkedIn can't prefill text through share-offsite, so the draft goes to the clipboard first
   * and the composer opens with the same text in the query (LinkedIn may ignore it).
   */
  const shareLinkedIn = useCallback(
    (text: string, fallback?: RefObject<HTMLElement | null>) => {
      const full = `${text}\n\n${reportUrl}`;
      // Open synchronously so popup blockers see a user gesture; the clipboard write races it.
      window.open(
        `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(full)}`,
        "_blank",
        "noopener,noreferrer",
      );
      void copy(full, { key: "post", title: "Post copied for LinkedIn", description: "Paste it into your LinkedIn post.", fallback });
    },
    [copy, reportUrl],
  );

  const shareWhatsApp = useCallback(
    (text: string) =>
      window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${reportUrl}`)}`, "_blank", "noopener,noreferrer"),
    [reportUrl],
  );

  const shareReddit = useCallback(() => {
    const title = `${report.title} scored ${report.score}/100 on Roast My API: "${summary.verdict}"`;
    window.open(
      `https://www.reddit.com/submit?url=${encodeURIComponent(reportUrl)}&title=${encodeURIComponent(title)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }, [report.score, report.title, reportUrl, summary.verdict]);

  /** Native share sheet with the image attached where the device takes files. Shown only when `canNativeShare`. */
  const shareNative = useCallback(
    async (text: string, format: CardFormat): Promise<void> => {
      if (typeof navigator.share !== "function") return;
      try {
        const file = new File([await cardBlob(card, format)], `apiforge-roast-${report.score}.png`, { type: "image/png" });
        const files = navigator.canShare?.({ files: [file] }) ? { files: [file] } : {};
        await navigator.share({ title: `${report.title}: ${report.score}/100`, text, url: reportUrl, ...files });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        toast.error("Couldn't open the share sheet", { description: "Use Copy post instead." });
      }
    },
    [card, report.score, report.title, reportUrl],
  );

  const saveCard = useCallback(
    async (format: CardFormat) => {
      try {
        const href = URL.createObjectURL(await cardBlob(card, format));
        const link = document.createElement("a");
        link.download = `apiforge-roast-${report.score}-${format}.png`;
        link.href = href;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(href), 10_000);
        toast.success("Image saved", { description: link.download, id: "roast-card" });
      } catch {
        toast.error("Couldn't save the image", { description: "Take a screenshot of the card instead.", id: "roast-card" });
      }
    },
    [card, report.score],
  );

  const copyCard = useCallback(
    async (format: CardFormat) => {
      try {
        // The promise goes in as it is: Safari rejects a clipboard write that waits for the image first.
        await navigator.clipboard.write([new ClipboardItem({ "image/png": cardBlob(card, format) })]);
        setCopied("image");
        window.setTimeout(() => setCopied((k) => (k === "image" ? null : k)), 2000);
        toast.success("Image copied", { description: "Paste it into your post.", id: "roast-card" });
      } catch {
        toast.error("Couldn't copy the image", { description: "Use Save image instead.", id: "roast-card" });
      }
    },
    [card],
  );

  return {
    card,
    reportUrl,
    badgeUrl,
    markdown,
    html,
    draftFor,
    challengeUrl,
    challengeMessage,
    challengeText,
    copied,
    canNativeShare,
    copy,
    shareX,
    shareLinkedIn,
    shareNative,
    shareWhatsApp,
    shareReddit,
    saveCard,
    copyCard,
  };
}
