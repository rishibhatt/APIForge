import Link from "next/link";
import Image from "next/image";
import type { TranslateFn } from "@/context/LanguageContext";
import AppLogo, { Wordmark } from "@/components/atomic/atoms/AppLogo/AppLogo";
import styles from "./LandingFooter.module.css";

const LINKEDIN_HREF = "https://www.linkedin.com/in/rishab-bhatt-7ba7111ab/";
const X_HREF = "https://x.com/Rishi_o07";
const GITHUB_REPO_HREF = "https://github.com/rishibhatt/APIForge";

export interface LandingFooterProps {
  t?: TranslateFn;
}

type FooterLink = { href: string; label: string; external?: boolean };

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Product",
    links: [
      { href: "/#parse-api", label: "Workspace" },
      { href: "/api-score", label: "API quality score" },
      { href: "/api-quality-checker", label: "API quality checker" },
      { href: "/openapi-validator", label: "OpenAPI validator" },
      { href: "/swagger-validator", label: "Swagger validator" },
      { href: "/api-testing", label: "API testing" },
      { href: "/roast-my-api", label: "Roast my API" },
    ],
  },
  {
    title: "Guides",
    links: [
      { href: "/guides/openapi-best-practices", label: "OpenAPI best practices" },
      { href: "/guides/rest-api-design-best-practices", label: "REST API design" },
      { href: "/guides/rest-api-error-handling", label: "Error handling" },
      { href: "/guides/swagger-vs-openapi", label: "Swagger vs OpenAPI" },
      { href: "/guides", label: "All guides" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/glossary", label: "Glossary" },
      { href: "/examples", label: "OpenAPI examples" },
      { href: "/checklists", label: "Checklists" },
      { href: "/compare", label: "Comparisons" },
      { href: "/reference", label: "Reference" },
      { href: "/about", label: "About" },
      { href: "/support", label: "Support" },
    ],
  },
  {
    title: "Connect",
    links: [
      { href: GITHUB_REPO_HREF, label: "GitHub", external: true },
      { href: LINKEDIN_HREF, label: "LinkedIn", external: true },
      { href: X_HREF, label: "X", external: true },
    ],
  },
];

/** Where paper shows through the top of the painting. Tiles lean like the slash in the logo. */
const EDGE = [
  "####.#########.#######.######.########.#####",
  "##.#..####..#.#.####.#..##.#.####..#.###.#.#",
  "#..#...##.....#..#......#.....##.....#......",
];
const TILE = 36;
const ROW = 28;
const LEAN = 0.4;
const EDGE_PATHS = EDGE.map((row, y) =>
  row
    .split("")
    .map((cell, x) => (cell === "#" ? `M${x * TILE} ${y * ROW}h${TILE + 0.5}l${-ROW * LEAN} ${ROW}h${-TILE - 0.5}Z` : ""))
    .join(""),
);

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function LandingFooter(_props: LandingFooterProps) {
  return (
    <footer className={styles.footer}>
      <div className={styles.art} aria-hidden>
        <Image src="/images/home/ember.jpg" alt="" fill sizes="100vw" />
      </div>
      <svg className={styles.edge} viewBox={`0 0 ${40 * TILE} ${3 * ROW}`} preserveAspectRatio="xMidYMin slice" aria-hidden>
        {EDGE_PATHS.map((d, y) => (
          // Each row leans on from the one above, so the slashes line up.
          <path key={d} d={d} transform={`translate(${-y * ROW * LEAN} 0)`} />
        ))}
      </svg>
      <Wordmark className={styles.wordmark} />

      <div className={styles.card}>
        <div className={styles.top}>
          <div className={styles.brandCol}>
            <Link href="/" className={styles.brand} aria-label="APIForge home">
              <AppLogo size={26} />
              <Wordmark size={15} />
            </Link>
            <p>Parse, run, score and type any OpenAPI or Swagger spec in one browser tab.</p>
          </div>
          <nav className={styles.columns} aria-label="Footer">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h2>{col.title}</h2>
                <ul>
                  {col.links.map((l) => (
                    <li key={l.href}>
                      {l.external ? (
                        <a href={l.href} target="_blank" rel="noopener noreferrer">
                          {l.label}
                        </a>
                      ) : (
                        <Link href={l.href}>{l.label}</Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <p className={styles.legal}>
          <span>© {new Date().getFullYear()} APIForge. Free and MIT-licensed.</span>
          <span>Built by Rishab Bhatt</span>
        </p>
      </div>
    </footer>
  );
}
