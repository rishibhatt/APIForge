export type Theme = "light" | "dark";

/**
 * The workspace and Roast start dark, every other page starts light. Each side remembers its own choice.
 * The home page is drawn for light only and has no toggle, so it has no key to read.
 */
const SCOPES = {
  app: { key: "apiforge-theme-app", fallback: "dark" },
  site: { key: "apiforge-theme", fallback: "light" },
  home: { key: "", fallback: "light" },
} as const;
export type ThemeScope = keyof typeof SCOPES;

/** Roast, and the report pages the workspace opens. The workspace itself lives at "/". */
const APP_PATH = /^\/(roast|roast-my-api|analysis|auto-fix)(\/|$)/;

export function themeScope(pathname: string, workspaceOpen: boolean): ThemeScope {
  if (pathname === "/") return workspaceOpen ? "app" : "home";
  return APP_PATH.test(pathname) ? "app" : "site";
}

/** Holds this tab's choice, so the toggle still works when storage is blocked. */
const picked: Partial<Record<ThemeScope, Theme>> = {};
const listeners = new Set<() => void>();

export const defaultTheme = (scope: ThemeScope): Theme => SCOPES[scope].fallback;

export function readTheme(scope: ThemeScope): Theme {
  let saved: string | null | undefined = picked[scope];
  try {
    saved ??= localStorage.getItem(SCOPES[scope].key);
  } catch {}
  return saved === "light" || saved === "dark" ? saved : SCOPES[scope].fallback;
}

export function saveTheme(scope: ThemeScope, theme: Theme) {
  picked[scope] = theme;
  try {
    localStorage.setItem(SCOPES[scope].key, theme);
  } catch {}
  listeners.forEach((l) => l());
}

export function subscribeTheme(onChange: () => void) {
  // Another tab changed it: storage is newer than this tab's copy.
  const onStorage = () => {
    delete picked.app;
    delete picked.site;
    onChange();
  };
  listeners.add(onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Runs before first paint, so a page never flashes the wrong theme. "/" always loads as the home page. */
export const THEME_SCRIPT = `(function(){var p=location.pathname,s=${JSON.stringify(SCOPES)}[p==="/"?"home":${APP_PATH}.test(p)?"app":"site"],t;try{t=localStorage.getItem(s.key)}catch(e){}if(t!=="light"&&t!=="dark")t=s.fallback;var d=document.documentElement;d.classList.toggle("dark",t==="dark");d.style.colorScheme=t})()`;
