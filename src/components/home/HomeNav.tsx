"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import AppLogo, { Wordmark } from "@/components/atomic/atoms/AppLogo/AppLogo";
import s from "./Home.module.css";

export const GITHUB_HREF = "https://github.com/rishibhatt/APIForge";

type Group = "tools" | "learn";
type Item = { href: string; label: string; note: string; art: string; proof: string };

/* `proof` is what the page gives you. Petstore results come from the real scorer. */
const GROUPS: Record<Group, { label: string; items: Item[] }> = {
  tools: {
    label: "Tools",
    items: [
      { href: "/api-score", label: "API score", note: "How the 100 points work", art: "dawn", proof: "Swagger Petstore scores 86 out of 100." },
      { href: "/openapi-validator", label: "OpenAPI validator", note: "Check a spec for errors", art: "sky", proof: "POST /pet has no successful response documented." },
      { href: "/api-testing", label: "API testing", note: "Send requests from the browser", art: "clay", proof: "GET /pet/1, checked against its schema field by field." },
      { href: "/api-quality-checker", label: "Quality checker", note: "Find design faults by route", art: "sky", proof: "Petstore naming: 15.5 out of 20." },
      { href: "/roast-my-api", label: "Roast my API", note: "The same score, less polite", art: "dusk", proof: "PUT /pet documents three ways to fail and no way to succeed." },
    ],
  },
  learn: {
    label: "Learn",
    items: [
      { href: "/guides", label: "Guides", note: "Design, errors, versioning", art: "dawn", proof: "Start with OpenAPI best practices." },
      { href: "/examples", label: "Examples", note: "Specs you can copy", art: "clay", proof: "Take a working spec and change the names." },
      { href: "/checklists", label: "Checklists", note: "Before you ship", art: "sky", proof: "Go through the list, then publish." },
      { href: "/compare", label: "Comparisons", note: "Swagger, Postman and others", art: "dusk", proof: "See which tool does which job." },
      { href: "/glossary", label: "Glossary", note: "API terms in plain words", art: "clay", proof: "Look up a term without leaving the page." },
    ],
  },
};
const KEYS = Object.keys(GROUPS) as Group[];

/** The site nav. On the home page it is part of the page; elsewhere it floats and offers the theme switch. */
export default function HomeNav({ themeToggle }: { themeToggle?: ReactNode }) {
  // "menu" is the small-screen state: both groups in one panel.
  const [open, setOpen] = useState<Group | "menu" | null>(null);
  const [active, setActive] = useState<Item>(GROUPS.tools.items[0]);
  const barRef = useRef<HTMLDivElement>(null);

  const show = (next: Group | "menu" | null) => {
    setOpen(next);
    if (next && next !== "menu") setActive(GROUPS[next].items[0]);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(null);
      barRef.current?.querySelector<HTMLElement>(`[data-trigger="${open}"]`)?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <header className={s.nav} data-open={open ?? undefined} data-fixed={themeToggle ? "" : undefined}>
      <div
        ref={barRef}
        className={s.navBar}
        onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(null);
        }}
      >
        <div className={s.navRow}>
          <Link href="/" className={s.brand} aria-label="APIForge home">
            <AppLogo size={26} />
            <Wordmark size={15} />
          </Link>

          <nav className={s.navLinks} aria-label="Main">
            {KEYS.map((key) => (
              <button
                key={key}
                type="button"
                data-trigger={key}
                className={s.navLink}
                aria-expanded={open === key}
                aria-controls="nav-panel"
                onClick={() => show(open === key ? null : key)}
                onPointerEnter={() => {
                  // Like a menu bar: once a panel is open, pointing at the other title switches to it.
                  if (open && open !== key) show(key);
                }}
              >
                {GROUPS[key].label}
                <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden>
                  <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              </button>
            ))}
            <Link href="/roast-my-api" className={s.navLink}>
              Roast my API
            </Link>
            <a className={s.navLink} href={GITHUB_HREF} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </nav>

          <div className={s.navEnd}>
            {themeToggle}
            <a className={s.buttonSmall} href={themeToggle ? "/#parse-api" : "#parse-api"} onClick={() => setOpen(null)}>
              Open a spec
            </a>
            <button
              type="button"
              data-trigger="menu"
              className={s.burger}
              aria-label="Menu"
              aria-expanded={open === "menu"}
              aria-controls="nav-panel"
              onClick={() => show(open ? null : "menu")}
            >
              <span />
              <span />
            </button>
          </div>
        </div>

        <div id="nav-panel" className={s.panel}>
          <div className={s.panelClip}>
            <div className={s.panelBody}>
              <div className={s.panelLists}>
                {KEYS.map((key) => (
                  <div key={key} className={s.panelGroup} data-group={key}>
                    <h2>{GROUPS[key].label}</h2>
                    <ul>
                      {GROUPS[key].items.map((item) => (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            className={s.panelLink}
                            data-active={item === active || undefined}
                            onPointerEnter={() => setActive(item)}
                            onFocus={() => setActive(item)}
                            onClick={() => setOpen(null)}
                          >
                            <strong>{item.label}</strong>
                            <span>{item.note}</span>
                            <code>{item.href}</code>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                <a className={s.panelGithub} href={GITHUB_HREF} target="_blank" rel="noopener noreferrer">
                  GitHub
                </a>
              </div>
              {open && open !== "menu" ? (
                <div className={s.panelArt} aria-hidden>
                  <Image key={active.art} src={`/images/home/${active.art}.jpg`} alt="" fill sizes="420px" />
                  <p key={active.href}>{active.proof}</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
      <div className={s.navVeil} aria-hidden />
    </header>
  );
}
