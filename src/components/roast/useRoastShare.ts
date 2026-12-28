"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { SanitizedRoastReport } from "@/lib/roast/types";
import { cardOf } from "@/lib/roast/card";
import { toast } from "@/components/providers/Toaster/toast";
import { cardBlob, type CardFormat } from "./renderCard";

const FALLBACK_ORIGIN = "https://apiforge.info";

export type CopyKey = "link" | "badge" | "post" | "challenge" | CardFormat;
export interface CopyOptions {
  key?: CopyKey;
  /** Toast title on success. */
  title?: string;
  description?: string;
}

export function useRoastShare(report: SanitizedRoastReport) {
  const [origin, setOrigin] = useState(FALLBACK_ORIGIN);
  const [copied, setCopied] = useState<CopyKey | null>(null);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
    setCanNativeShare(typeof navigator.share === "function");
  }, []);

  const card = useMemo(() => cardOf(report), [report]);
  const token = report.shareToken ? `?r=${report.shareToken}` : "";
  const reportUrl = `${origin}/roast/${report.id}${token}`;
  const badge = `[![APIForge score](${origin}/api/roast/badge/${report.id}${token})](${reportUrl})`;
  // Stays well under X's 280 with the link: the title is the only part of unknown length.
  const title = report.title.length > 60 ? `${report.title.slice(0, 59).trim()}…` : report.title;
  const post = `${title} got roasted: ${report.score}/100.\n\nOfficially "${card.persona}". ${card.line}\n\nWho is yours?`;

  // CONTRACT with the /roast-my-api entry page: `beat` is 0-100, `from` is the title (max 60 chars).
  const challengeUrl = `${origin}/roast-my-api?beat=${report.score}&from=${encodeURIComponent(report.title.slice(0, 60))}`;
  const challengeText = `I got ${report.score}/100 on Roast My API. Apparently my API is "${card.persona}". Beat it: ${challengeUrl}`;

  const copy = useCallback(async (text: string, opts: CopyOptions = {}): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      toast.error("Couldn't copy", {
        description: "Your browser blocked the clipboard. Allow it for this site and try again.",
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

  const shareX = useCallback(() => {
    const intent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(post)}&url=${encodeURIComponent(reportUrl)}`;
    window.open(intent, "_blank", "noopener,noreferrer");
  }, [post, reportUrl]);

  /**
   * LinkedIn can't prefill text through share-offsite, so the draft goes to the clipboard first
   * and the composer opens with the same text in the query (LinkedIn may ignore it).
   */
  const shareLinkedIn = useCallback(
    () => {
      const full = `${post}\n\n${reportUrl}`;
      // Open synchronously so popup blockers see a user gesture; the clipboard write races it.
      window.open(
        `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(full)}`,
        "_blank",
        "noopener,noreferrer",
      );
      void copy(full, { key: "post", title: "Post copied for LinkedIn", description: "Paste it into your LinkedIn post." });
    },
    [copy, post, reportUrl],
  );

  const shareWhatsApp = useCallback(
    () =>
      window.open(`https://wa.me/?text=${encodeURIComponent(`${post}\n\n${reportUrl}`)}`, "_blank", "noopener,noreferrer"),
    [post, reportUrl],
  );

  const shareReddit = useCallback(() => {
    const title = `${report.title} scored ${report.score}/100 on Roast My API and got "${card.persona}"`;
    window.open(
      `https://www.reddit.com/submit?url=${encodeURIComponent(reportUrl)}&title=${encodeURIComponent(title)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }, [report.score, report.title, reportUrl, card.persona]);

  /** Native share sheet with the image attached where the device takes files. Shown only when `canNativeShare`. */
  const shareNative = useCallback(
    async (): Promise<void> => {
      if (typeof navigator.share !== "function") return;
      try {
        const file = new File([await cardBlob(card, "story")], `apiforge-roast-${report.score}.png`, { type: "image/png" });
        const files = navigator.canShare?.({ files: [file] }) ? { files: [file] } : {};
        await navigator.share({ title: `${report.title}: ${report.score}/100`, text: post, url: reportUrl, ...files });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        toast.error("Couldn't open the share sheet", { description: "Save the image and post it by hand." });
      }
    },
    [card, post, report.score, report.title, reportUrl],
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
        setCopied(format);
        window.setTimeout(() => setCopied((k) => (k === format ? null : k)), 2000);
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
    badge,
    challengeUrl,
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
