import AiOrb from "@/components/ai/AiOrb";
import AppLogo, { Wordmark } from "@/components/atomic/atoms/AppLogo/AppLogo";
import type { RoastCardData } from "@/lib/roast/card";
import RollingScore from "./RollingScore";
import { TIER_LABELS } from "./labels";
import styles from "./RoastCard.module.css";

/** The roast as one tall card: the API on top, the score inside the orb, who that makes it, and our name. */
export default function RoastCard({ data }: { data: RoastCardData }) {
  return (
    <section className={`${styles.card} ${styles.embers}`} aria-label={`Roast card: ${data.title}, ${data.score} out of 100`}>
      <div className={styles.top}>
        <p className={styles.title}>{data.title}</p>
        <p className={styles.source}>{data.source}</p>
      </div>
      <div className={styles.ball}>
        <AiOrb size={272} className={styles.orb} />
        <p className={styles.score}>
          <RollingScore value={data.score} />
          {TIER_LABELS[data.tier]}
        </p>
      </div>
      <div className={styles.foot}>
        <p className={styles.persona}>{data.persona}</p>
        <p className={styles.line}>{data.line}</p>
        <p className={styles.brand}>
          <span className={styles.lockup} role="img" aria-label="APIForge">
            <AppLogo size={22} />
            <Wordmark size={15} />
          </span>
          apiforge.info/roast-my-api
        </p>
      </div>
    </section>
  );
}
