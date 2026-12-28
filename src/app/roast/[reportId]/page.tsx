import type { Metadata } from "next";
import PublicRoastClient from "./PublicRoastClient";
import { cardOf } from "@/lib/roast/card";
import { findRoastReport } from "@/lib/roast/roastStorage";
import { normalizeDescription, resolveTitle, SITE_URL } from "@/lib/seo/metadata";

interface PageProps {
  params: { reportId: string };
  searchParams: { r?: string | string[] };
}

const tokenOf = ({ r }: PageProps["searchParams"]) => (typeof r === "string" ? r : undefined);

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const report = findRoastReport(params.reportId, tokenOf(searchParams));

  if (!report) {
    return {
      title: "Roast Report Not Found",
      description: "The requested API quality roast report could not be found or has expired.",
      alternates: { canonical: `${SITE_URL}/roast/${params.reportId}` },
      robots: { index: false, follow: true },
    };
  }

  // Shared reports are for people with the link, so they are not indexed.
  const title = `${report.title}: API Roast (${report.score}/100)`;
  const description = normalizeDescription(
    `${report.title} scored ${report.score}/100 (${report.summary.verdict}). ${report.summary.roast}`
  );
  const card = cardOf(report);
  // The roast card, rendered by the edge /api/og route from the data below.
  const imageUrl = `${SITE_URL}/api/og?${new URLSearchParams({
    type: "Roast",
    title,
    score: String(report.score),
    verdict: report.summary.verdict,
    api: card.title,
    ...(card.charge ? { charge: card.charge } : {}),
  }).toString()}`;
  // Scrapers follow og:url, so it keeps the signed copy of the report.
  const reportUrl = `${SITE_URL}/roast/${params.reportId}${report.shareToken ? `?r=${report.shareToken}` : ""}`;

  return {
    title: resolveTitle(title),
    description,
    keywords: ["API roast", report.title, "OpenAPI quality report", "API audit"],
    alternates: {
      canonical: reportUrl,
    },
    robots: {
      index: false,
      follow: true,
    },
    openGraph: {
      title,
      description,
      url: reportUrl,
      siteName: "APIForge",
      type: "article",
      images: [{ url: imageUrl, width: 1200, height: 630, alt: `API Quality Roast for ${report.title}` }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default function PublicRoastPage({ params, searchParams }: PageProps) {
  const report = findRoastReport(params.reportId, tokenOf(searchParams));
  const jsonLd = report
    ? {
        "@context": "https://schema.org",
        "@type": "TechArticle",
        "headline": `${report.title} API Quality Roast Report (${report.score}/100)`,
        "description": report.summary.roast,
        "url": `${SITE_URL}/roast/${params.reportId}`,
        "author": {
          "@type": "Organization",
          "name": "APIForge",
          "url": SITE_URL,
        },
      }
    : null;

  return (
    <>
      {jsonLd ? (
        <script
          type="application/ld+json"
          // The title comes from someone else's spec, so "</script>" must not end this tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      ) : null}
      <PublicRoastClient report={report} />
    </>
  );
}
