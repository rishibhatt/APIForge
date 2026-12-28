"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import MaterialIcon from "@/components/atomic/atoms/Icon/MaterialIcon";
import { MEME_FOCUS } from "@/lib/roast/memeConfig";
import { selectRoastMeme, shortenPaths } from "@/lib/roast/memeSelector";
import type { SanitizedRoastReport } from "@/lib/roast/types";
import RoastCard from "./RoastCard";
import { useRoastShare } from "./useRoastShare";
import styles from "./RoastPoster.module.css";

export interface RoastPosterProps {
  report: SanitizedRoastReport;
  /** Someone opened a shared link: invite them to beat it. */
  isPublic?: boolean;
  variantNumber?: number;
  isRoasting?: boolean;
  /** Absent on shared links. */
  onRoastAgain?: () => void;
  onReset?: () => void;
}

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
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

/** The result: the verdict over the roast card and the clip as one row, then one-tap sharing. */
export default function RoastPoster({ report, isPublic = false, variantNumber = 1, isRoasting, onRoastAgain, onReset }: RoastPosterProps) {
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

  const caption = shortenPaths(clip.caption);

  return (
    <section className={`dark ${styles.stage}`} aria-labelledby="roast-verdict">
      <h1 id="roast-verdict" className={styles.verdict}>
        {summary.verdict}
      </h1>
      <div className={styles.card}>
        <RoastCard data={s.card} />
      </div>
      <figure className={styles.meme}>
        <figcaption key={caption} className={`${styles.memeCaption} t-stream-w`}>
          {caption}
        </figcaption>
        <div className={styles.screen}>
          <video
            ref={videoRef}
            key={clip.src}
            className={styles.video}
            style={{ objectPosition: `center ${MEME_FOCUS[clip.id] ?? "50%"}` }}
            src={clip.src}
            muted={muted}
            autoPlay={playing}
            loop
            playsInline
            preload="auto"
            aria-hidden
          />
          <button type="button" className={styles.play} onClick={togglePlay} aria-label={playing ? "Pause clip" : "Play clip"}>
            {playing ? null : (
              <span className={styles.playIcon}>
                <MaterialIcon name="play_arrow" />
              </span>
            )}
          </button>
          <button type="button" className={styles.memeBtn} onClick={toggleMute} aria-label={muted ? "Turn sound on" : "Mute"}>
            <MaterialIcon name={muted ? "volume_off" : "volume_up"} size="sm" />
            {muted ? "Sound on" : null}
          </button>
          <button type="button" className={`${styles.memeBtn} ${styles.shuffle}`} onClick={nextClip} aria-label="Another clip" title="Another clip">
            <MaterialIcon name="shuffle" size="sm" />
          </button>
        </div>
      </figure>

      <div className={styles.result}>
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
            onClick={s.shareX}
          >
            <XIcon />
            Post on X
          </button>
          <button type="button" className={styles.btn} onClick={s.shareLinkedIn}>
            LinkedIn
          </button>
          <button type="button" className={styles.btn} onClick={s.shareWhatsApp}>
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
          {s.canNativeShare ? (
            <button type="button" className={styles.btn} onClick={s.shareNative}>
              <MaterialIcon name="ios_share" size="sm" />
              More
            </button>
          ) : null}
        </div>

        <blockquote className={styles.roast} aria-live="polite">
          <p key={summary.roast} className="t-stream-w">
            <RoastText text={summary.roast} />
          </p>
        </blockquote>
        {summary.model ? <p className={styles.take}>Written by {summary.model}</p> : null}
        {variantNumber > 1 ? <p className={styles.take}>Take {variantNumber}. The score stays rule-based.</p> : null}

        {isPublic ? null : (
          <div className={styles.next}>
            <button
              type="button"
              onClick={() => s.copy(s.challengeText, { key: "challenge", title: "Challenge copied", description: "Your friend sees your score first, then roasts theirs." })}
            >
              {s.copied === "challenge" ? "Challenge copied" : "Dare a friend"}
            </button>
            {onRoastAgain ? (
              <button type="button" onClick={onRoastAgain} disabled={isRoasting} aria-busy={isRoasting}>
                {isRoasting ? "Rewriting…" : "Roast it again"}
              </button>
            ) : null}
            {onReset ? (
              <button type="button" onClick={onReset}>
                Roast another API
              </button>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
