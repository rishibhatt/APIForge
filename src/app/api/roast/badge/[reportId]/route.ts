import { NextResponse } from "next/server";
import { MARK_PARTS } from "@/constants/brand";
import { findRoastReport } from "@/lib/roast/roastStorage";

export const runtime = "nodejs";

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

/** Shields-style README badge: "APIForge score | 86/100". */
export async function GET(
  request: Request,
  { params }: { params: { reportId: string } },
) {
  const report = findRoastReport(params.reportId, new URL(request.url).searchParams.get("r"));

  if (!report) {
    return new NextResponse("Report not found or expired", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  const score = Math.max(0, Math.min(100, Math.round(report.score)));
  const color = score >= 80 ? "#047857" : score >= 50 ? "#a16207" : "#b91c1c";
  const label = "APIForge score";
  const value = `${score}/100`;
  const labelW = 114;
  const valueW = 54;
  const w = labelW + valueW;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${label}: ${value}">
  <title>${label}: ${value}</title>
  <clipPath id="r"><rect width="${w}" height="20" rx="4"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${labelW}" height="20" fill="#26221e"/>
    <rect x="${labelW}" width="${valueW}" height="20" fill="${color}"/>
  </g>
  <g transform="translate(6, 3) scale(0.22)">
    <path fill="#fcfaf5" d="${MARK_PARTS.join("")}"/>
  </g>
  <g fill="#fff" font-family="${FONT}" font-size="11">
    <text x="24" y="14" font-weight="500">APIForge score</text>
    <text x="${labelW + valueW / 2}" y="14" font-weight="700" text-anchor="middle">${value}</text>
  </g>
</svg>`;

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
