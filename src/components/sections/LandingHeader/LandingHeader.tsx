"use client";

import type { TranslateFn } from "@/context/LanguageContext";
import ThemeToggle from "@/components/atomic/molecules/ThemeToggle/ThemeToggle";
import HomeNav from "@/components/home/HomeNav";

export interface LandingHeaderProps {
  t?: TranslateFn;
  /** Kept for API compatibility; every route shares the full nav. */
  minimal?: boolean;
}

const LABELS: Record<string, string> = {
  "a11y.themeSwitchToLight": "Switch to light theme",
  "a11y.themeSwitchToDark": "Switch to dark theme",
};

const fallbackT = (k: string) => LABELS[k] ?? k;

export default function LandingHeader({ t = fallbackT }: LandingHeaderProps) {
  return <HomeNav themeToggle={<ThemeToggle t={t} variant="icon" />} />;
}
