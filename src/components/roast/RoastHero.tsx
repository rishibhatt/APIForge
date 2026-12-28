import type { ReactNode } from "react";
import ExampleCards from "./ExampleCards";
import styles from "./RoastHero.module.css";

/** Entry stage: the ask on one side, an example roast card on the other. */
export default function RoastHero({ children }: { children: ReactNode }) {
  return (
    <section className={`dark ${styles.stage}`}>
      <div className={styles.copy}>
        <h1 className={styles.title}>
          <span>Ship it.</span> <span className={styles.heat}>We&apos;ll judge it.</span>
        </h1>
        <p className={styles.sub}>
          Paste an OpenAPI or Swagger spec. We score it out of 100, roast your actual endpoints and hand
          you a card to post. Free, with no sign-up.
        </p>
        {children}
      </div>
      <ExampleCards />
    </section>
  );
}
