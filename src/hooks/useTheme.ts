"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { defaultTheme, readTheme, saveTheme, subscribeTheme, themeScope, type Theme } from "@/lib/theme";
import { useWorkspaceStore } from "@/store/workspaceStore";

/** The theme of the surface on screen: the workspace and Roast share one choice, the other pages another. */
export function useTheme() {
  const scope = themeScope(usePathname(), useWorkspaceStore((s) => s.endpoints.length > 0));
  const theme = useSyncExternalStore(subscribeTheme, () => readTheme(scope), () => defaultTheme(scope));
  return { scope, theme, setTheme: (next: Theme) => saveTheme(scope, next) };
}
