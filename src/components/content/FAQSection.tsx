"use client";

import { useState } from "react";
import type { FAQItem } from "@/content/types";
import styles from "./content.module.css";

export interface FAQSectionProps {
  faqs?: FAQItem[];
  title?: string;
}

/**
 * First question open, one open at a time. Panels stay in the DOM so answers remain crawlable, and
 * open fully when JS is off via the noscript rule. Motion is t-acc in src/styles/transitions.css.
 */
export default function FAQSection({ faqs, title = "Frequently asked questions" }: FAQSectionProps) {
  const [open, setOpen] = useState<number | null>(0);

  if (!faqs || faqs.length === 0) return null;

  return (
    <section className={styles.faqSection} aria-labelledby="faq">
      <noscript>
        <style>{`.t-acc .t-acc-panel{grid-template-rows:1fr!important}.t-acc .t-acc-panel-inner{opacity:1!important;filter:none!important;visibility:visible!important}`}</style>
      </noscript>
      <h2 id="faq" className={styles.faqHeading}>{title}</h2>
      <div className={styles.faqList} data-reveal-group>
        {faqs.map((faq, idx) => {
          const isOpen = open === idx;
          return (
            <div key={idx} className={`t-acc ${styles.faqItem}`} data-open={isOpen} data-reveal-item>
              <h3 className={styles.faqHead}>
                <button
                  type="button"
                  id={`faq-q-${idx}`}
                  className={styles.faqQuestion}
                  aria-expanded={isOpen}
                  aria-controls={`faq-a-${idx}`}
                  onClick={() => setOpen(isOpen ? null : idx)}
                >
                  <span>{faq.question}</span>
                  <span className="t-acc-chevron" aria-hidden>
                    <svg viewBox="0 0 16 16" width="16" height="16">
                      <path d="M4 6.5 8 10l4-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </button>
              </h3>
              <div id={`faq-a-${idx}`} role="region" aria-labelledby={`faq-q-${idx}`} className="t-acc-panel">
                <div className="t-acc-panel-inner">
                  <div className={styles.faqAnswer}>{faq.answer}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
