"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import MaterialIcon from "@/components/atomic/atoms/Icon/MaterialIcon";
import { selectRoastMeme } from "@/lib/roast/memeSelector";
import type { SanitizedRoastReport } from "@/lib/roast/types";
import RoastCard from "./RoastCard";
import { XIcon } from "./ShareComposer";
import { useRoastShare } from "./useRoastShare";
import styles from "./RoastPoster.module.css";

export interface RoastPosterProps {
  report: SanitizedRoastReport;
  /** Someone opened a shared link: invite them to beat it. */
  isPublic?: boolean;
  variantNumber?: number;
}

interface Clip {
  id: string;
  src: string;
  caption: string;
}

/** Render the roast's `inline code` spans as real code. */
function RoastText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("`") && part.endsWith("`") ? (
          <code key={i}>{part.slice(1, -1)}</code>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/** The result: the roast card, with the verdict, the clip and one-tap sharing beside it. */
export default function RoastPoster({ report, isPublic = false, variantNumber = 1 }: RoastPosterProps) {
  const { summary } = report;
  const s = useRoastShare(report);

  // Server-picked clip first so the shared link shows the same meme and caption.
  const [clip, setClip] = useState<Clip>(() => {
    if (summary.meme) return { id: summary.meme.id, src: summary.meme.src, caption: summary.meme.caption };
    const pick = selectRoastMeme(summary);
    return { id: pick.meme.id, src: pick.meme.src, caption: pick.caption };
  });
  const [recent, setRecent] = useState<string[]>([]);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Keep the caption in sync when "Roast it again" brings a new AI caption.
  useEffect(() => {
    if (summary.meme && summary.meme.id === clip.id && summary.meme.caption !== clip.caption) {
      setClip((c) => ({ ...c, caption: summary.meme!.caption }));
    }
  }, [summary.meme, clip.id, clip.caption]);

  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setPlaying(false);
    videoRef.current?.pause();
  }, []);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted && v.paused) {
      void v.play();
      setPlaying(true);
    }
  };

  const nextClip = () => {
    const next = selectRoastMeme(summary, { excludeId: clip.id, recentMemeIds: recent });
    setRecent((r) => [...r.slice(-3), clip.id]);
    setClip({ id: next.meme.id, src: next.meme.src, caption: next.caption });
    setPlaying(true);
  };

  return (
    <section className={`dark ${styles.stage}`} aria-labelledby="roast-verdict">
      <div className={styles.card}>
        <RoastCard data={s.card} />
      </div>

      <div className={styles.result}>
        <h1 id="roast-verdict" className={styles.verdict}>
          {summary.verdict}
        </h1>
        <blockquote className={styles.roast} aria-live="polite">
          <p key={summary.roast} className="t-stream-w">
            <RoastText text={summary.roast} />
          </p>
        </blockquote>

        {isPublic ? (
          <div className={styles.dare}>
            <p>Think your API beats {report.score}?</p>
            <Link href={s.challengeUrl} className={styles.primary}>
              Roast mine
            </Link>
          </div>
        ) : null}

        <div className={styles.share} role="group" aria-label="Share this roast">
          <button
            type="button"
            className={isPublic ? styles.btn : styles.primary}
            onClick={() => s.shareX(s.draftFor("roast"))}
          >
            <XIcon />
            Post on X
          </button>
          <button type="button" className={styles.btn} onClick={() => s.shareLinkedIn(s.draftFor("dev"))}>
            LinkedIn
          </button>
          <button type="button" className={styles.btn} onClick={() => s.shareWhatsApp(s.draftFor("roast"))}>
            WhatsApp
          </button>
          <button type="button" className={styles.btn} onClick={s.shareReddit}>
            Reddit
          </button>
          <button
            type="button"
            className={styles.btn}
            onClick={() => s.copy(s.reportUrl, { key: "link", title: "Link copied", description: "Anyone with it can open this report." })}
          >
            <MaterialIcon name={s.copied === "link" ? "check" : "link"} size="sm" />
            {s.copied === "link" ? "Copied" : "Copy link"}
          </button>
        </div>

        <figure className={styles.meme}>
          <video
            ref={videoRef}
            key={clip.src}
            className={styles.video}
            src={clip.src}
            muted={muted}
            autoPlay={playing}
            loop
            playsInline
            preload="auto"
            aria-label={`Reaction clip: ${clip.caption}`}
          />
          <figcaption className={styles.memeCaption}>{clip.caption}</figcaption>
          <div className={styles.memeControls}>
            <button type="button" className={styles.memeBtn} onClick={togglePlay} aria-label={playing ? "Pause clip" : "Play clip"}>
              <MaterialIcon name={playing ? "pause" : "play_arrow"} size="sm" />
            </button>
            <button type="button" className={styles.memeBtn} onClick={toggleMute} aria-label={muted ? "Turn sound on" : "Mute"}>
              <MaterialIcon name={muted ? "volume_off" : "volume_up"} size="sm" />
            </button>
            <button type="button" className={`${styles.memeBtn} ${styles.memeBtnText}`} onClick={nextClip}>
              <MaterialIcon name="shuffle" size="sm" />
              <span>Another clip</span>
            </button>
          </div>
        </figure>
        {variantNumber > 1 ? <p className={styles.take}>Take {variantNumber}. The score stays rule-based.</p> : null}
      </div>
    </section>
  );
}
