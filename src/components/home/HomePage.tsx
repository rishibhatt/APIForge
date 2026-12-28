"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import type { TranslateFn } from "@/context/LanguageContext";
import FaqAccordion from "@/components/support/FaqAccordion";
import { HOME_FAQS } from "@/lib/support/faq";
import AiOrb from "@/components/ai/AiOrb";
import SpecUrlForm, { SAMPLE_SPECS } from "@/components/sections/HeroSection/SpecUrlForm";
import { useWorkspaceStore } from "@/store/workspaceStore";
import HomeNav from "./HomeNav";
import HomeFooter from "./HomeFooter";
import Bento from "./Bento";
import CardRow from "./CardRow";
import ScoreFixer from "./ScoreFixer";
import s from "./Home.module.css";

export interface HomePageProps {
  t: TranslateFn;
  isLoading: boolean;
  error: string | null;
  onForge: () => void;
  onOpenSpec: (url: string) => void;
}

export default function HomePage({ t, isLoading, error, onForge, onOpenSpec }: HomePageProps) {
  const toggleSupportModal = useWorkspaceStore((st) => st.toggleSupportModal);

  // Deep link: /?spec=<url> opens that spec straight in the workspace.
  const deepLinkHandled = useRef(false);
  useEffect(() => {
    if (deepLinkHandled.current) return;
    deepLinkHandled.current = true;
    const url = new URL(window.location.href);
    const spec = url.searchParams.get("spec");
    if (!spec || !/^https?:\/\//i.test(spec)) return;
    // Consume the param so returning to the landing page never re-parses it.
    url.searchParams.delete("spec");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    onOpenSpec(spec);
  }, [onOpenSpec]);

  const form = { t, isLoading, error, onForge, size: "hero" as const };

  return (
    <div className={`${s.home}`}>
      <a className={s.skip} href="#parse-api">
        Skip to the spec field
      </a>
      <HomeNav />
      <main>
        <section className={s.hero} id="parse-api" aria-labelledby="hero-heading">
          <div className={s.scene} aria-hidden>
            <Image src="/images/home/dawn.jpg" alt="" fill priority sizes="100vw" />
          </div>
          <div className={s.heroCopy}>
            <h1 id="hero-heading" className={s.h1}>
              Test an API straight from its Swagger link
            </h1>
            <p className={s.lede}>
              Send real requests, check every response against the schema and copy the TypeScript types. Free, with no
              account.
            </p>
            <div className={s.field}>
              <SpecUrlForm id="landing-forge-url" autoFocus {...form} />
              <div className={s.sampleRow} role="group" aria-label="Sample specs">
                {SAMPLE_SPECS.map((spec) => (
                  <button key={spec.url} type="button" className={s.sampleChip} disabled={isLoading} onClick={() => onOpenSpec(spec.url)}>
                    <AiOrb size={18} still />
                    Try {spec.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className={s.frame}>
          <CardRow />
          <Bento />
          <ScoreFixer />

          <section className={s.section} aria-labelledby="roast-heading">
            <div className={s.roast}>
              <Image src="/images/home/dusk.jpg" alt="" fill sizes="(min-width: 1320px) 1240px, 100vw" />
              <div className={s.roastCopy}>
                <h2 id="roast-heading" className={s.h2}>
                  Ship it. We&apos;ll judge it.
                </h2>
                <p>The same score, less polite. You get the worst offences in your own endpoints, what to fix first and a card to post.</p>
                <Link href="/roast-my-api" className={s.buttonLight}>
                  Roast my API
                </Link>
              </div>
              <blockquote className={s.verdict}>
                <p>
                  <code>PUT /pet</code> documents three ways to fail and no way to succeed.
                </p>
                <footer>Swagger Petstore, 86 out of 100</footer>
              </blockquote>
            </div>
          </section>

          <section className={s.section} id="faq" aria-labelledby="faq-heading">
            <div className={s.faq}>
              <div className={s.faqCopy}>
                <h2 id="faq-heading" className={s.h2}>
                  Before you paste a link
                </h2>
                <p>
                  What it does with your spec, what it costs and where it stops. The{" "}
                  <Link href="/support" className={s.textLink}>
                    support page
                  </Link>{" "}
                  explains the AI limit.
                </p>
              </div>
              <FaqAccordion items={HOME_FAQS} />
            </div>
          </section>
        </div>
      </main>

      <HomeFooter onSupport={toggleSupportModal}>
        <SpecUrlForm id="landing-cta-url" {...form} />
      </HomeFooter>
    </div>
  );
}
