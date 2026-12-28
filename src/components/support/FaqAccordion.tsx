"use client";

import { useState } from "react";
import type { SupportFaq } from "@/lib/support/faq";
import styles from "./Support.module.css";

/** Motion is t-acc in src/styles/transitions.css. */
export default function FaqAccordion({ items }: { items: SupportFaq[] }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className={styles.faqList}>
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.question} className={`t-acc ${styles.faqItem}`} data-open={isOpen}>
            <h3 className={styles.faqHeading}>
              <button
                type="button"
                className={styles.faqTrigger}
                aria-expanded={isOpen}
                aria-controls={`support-faq-${i}`}
                id={`support-faq-trigger-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                <span>{item.question}</span>
                <span className="t-acc-chevron" aria-hidden>
                  <svg viewBox="0 0 16 16" width="16" height="16">
                    <path d="M4 6.5 8 10l4-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </button>
            </h3>
            <div id={`support-faq-${i}`} role="region" aria-labelledby={`support-faq-trigger-${i}`} className="t-acc-panel">
              <div className="t-acc-panel-inner">
                <p className={styles.faqAnswer}>{item.answer}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
