"use client";

import { useState } from "react";
import { EXAMPLE_CARDS } from "@/lib/roast/card";
import RoastCard from "./RoastCard";
import styles from "./RoastHero.module.css";

export default function ExampleCards() {
  const [index, setIndex] = useState(0);

  return (
    <div className={styles.example}>
      <RoastCard data={EXAMPLE_CARDS[index]!} />
      <button
        type="button"
        className={`${styles.next} focusRing`}
        onClick={() => setIndex((index + 1) % EXAMPLE_CARDS.length)}
      >
        Show another example
      </button>
    </div>
  );
}
