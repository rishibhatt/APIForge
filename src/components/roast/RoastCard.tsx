import AiOrb from "@/components/ai/AiOrb";
import AppLogo from "@/components/atomic/atoms/AppLogo/AppLogo";
import type { RoastCardData } from "@/lib/roast/card";
import { TIER_LABELS } from "./labels";
import styles from "./RoastCard.module.css";

/** The roast as one tall card: the API on top, the score inside the orb, the worst habit under it. */
export default function RoastCard({ data }: { data: RoastCardData }) {
  const [habit, count] = data.charge?.split(", ") ?? [];
  return (
    <section className={`${styles.card} ${styles.embers}`} aria-label={`Roast card: ${data.title}, ${data.score} out of 100`}>
      <div className={styles.top}>
        <p className={styles.title}>{data.title}</p>
        <p className={styles.source}>{data.source}</p>
      </div>
      <div className={styles.ball}>
        <AiOrb size={272} className={styles.orb} />
        <p className={styles.score}>
          <span>{data.score}</span>
          {TIER_LABELS[data.tier]}
        </p>
      </div>
      <div className={styles.foot}>
        {habit ? <p className={styles.habit}>{habit}</p> : null}
        {count ? <p>{count}</p> : null}
        <p className={styles.address}>
          <AppLogo size={16} />
          apiforge.info/roast-my-api
        </p>
      </div>
    </section>
  );
}
