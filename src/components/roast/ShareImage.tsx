"use client";

import { useEffect, useRef, useState } from "react";
import type { RoastCardData } from "@/lib/roast/card";
import { CARD_FORMATS, renderCard, type CardFormat } from "./renderCard";
import styles from "./ShareImage.module.css";

/** The real share image, drawn by the same code that saves it. */
export default function ShareImage({ data, format }: { data: RoastCardData; format: CardFormat }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const { w, h, label } = CARD_FORMATS.find((f) => f.id === format)!;

  useEffect(() => {
    let live = true;
    setReady(false);
    renderCard(data, format)
      .then((card) => {
        const ctx = ref.current?.getContext("2d");
        if (!live || !ctx) return;
        ctx.drawImage(card, 0, 0);
        setReady(true);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [data, format]);

  return (
    <canvas
      key={format}
      ref={ref}
      width={w}
      height={h}
      className={styles.card}
      data-ready={ready}
      style={{ aspectRatio: `${w} / ${h}` }}
      role="img"
      aria-label={`${label} share image: ${data.title}, ${data.score} out of 100. ${data.verdict}`}
    />
  );
}
