"use client";

import { useEffect, useLayoutEffect, type ReactNode } from "react";
import { useTheme } from "@/hooks/useTheme";
import { readTheme, THEME_SCRIPT } from "@/lib/theme";

// React warns about layout effects on the server.
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Keeps <html> on the theme of the surface on screen. */
export function AppThemeProvider({ children }: { children: ReactNode }) {
  const { scope, theme } = useTheme();

  useBrowserLayoutEffect(() => {
    const root = document.documentElement;
    // Read again: while hydrating, `theme` is still the default.
    const now = readTheme(scope);
    // Switch in one step instead of every control fading at its own speed.
    const still = document.createElement("style");
    still.textContent = "*,*::before,*::after{transition:none!important}";
    document.head.append(still);
    root.classList.toggle("dark", now === "dark");
    root.style.colorScheme = now;
    void getComputedStyle(document.body).color;
    const timer = window.setTimeout(() => still.remove(), 1);
    return () => {
      window.clearTimeout(timer);
      still.remove();
    };
  }, [scope, theme]);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      {children}
    </>
  );
}
