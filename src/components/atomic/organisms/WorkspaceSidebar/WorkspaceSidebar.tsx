"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { TranslateFn } from "@/context/LanguageContext";
import MaterialIcon from "@/components/atomic/atoms/Icon/MaterialIcon";
import { groupEndpointsByTag } from "@/lib/extract-endpoints";
import { useFilteredEndpoints } from "@/hooks/useFilteredEndpoints";
import { WORKSPACE_SEARCH_INPUT_ID } from "@/constants/workspace-ui";
import {
  HTTP_METHODS_FILTER,
  useWorkspaceStore,
  type MethodFilterKey,
} from "@/store/workspaceStore";
import styles from "./WorkspaceSidebar.module.css";

function chipClass(
  base: string,
  m: MethodFilterKey,
  active: boolean,
): string {
  const map: Record<MethodFilterKey, string> = {
    GET: styles.chipGet,
    POST: styles.chipPost,
    PUT: styles.chipPut,
    PATCH: styles.chipPatch,
    DELETE: styles.chipDelete,
    HEAD: styles.chipHead,
    OPTIONS: styles.chipOptions,
  };
  return `${base} ${map[m] ?? ""} ${active ? styles.chipActive : ""}`.trim();
}

interface WorkspaceSidebarProps {
  t: TranslateFn;
  hasWorkspace: boolean;
}

export default function WorkspaceSidebar({
  t,
  hasWorkspace,
}: WorkspaceSidebarProps) {
  const specTitle = useWorkspaceStore((s) => s.specTitle);
  const specVersion = useWorkspaceStore((s) => s.specVersion);
  const selectedCollectionTag = useWorkspaceStore(
    (s) => s.selectedCollectionTag,
  );
  const setSelectedCollectionTag = useWorkspaceStore(
    (s) => s.setSelectedCollectionTag,
  );
  const setActiveEndpoint = useWorkspaceStore((s) => s.setActiveEndpoint);
  const mobileOpen = useWorkspaceStore((s) => s.mobileSidebarOpen);
  const setMobileSidebarOpen = useWorkspaceStore(
    (s) => s.setMobileSidebarOpen,
  );
  const activeEndpoint = useWorkspaceStore((s) => s.activeEndpoint);
  const endpointSearch = useWorkspaceStore((s) => s.endpointSearch);
  const setEndpointSearch = useWorkspaceStore((s) => s.setEndpointSearch);
  const methodFilters = useWorkspaceStore((s) => s.methodFilters);
  const toggleMethodFilter = useWorkspaceStore((s) => s.toggleMethodFilter);
  const focusMode = useWorkspaceStore((s) => s.focusMode);
  const endpoints = useWorkspaceStore((s) => s.endpoints);

  const filtered = useFilteredEndpoints();
  const grouped = useMemo(() => groupEndpointsByTag(filtered), [filtered]);

  const groupedKey = useMemo(
    () => Array.from(grouped.keys()).sort().join("\0"),
    [grouped],
  );

  const methodsInSpec = useMemo(() => {
    const used = new Set(endpoints.map((e) => e.method.toUpperCase()));
    return HTTP_METHODS_FILTER.filter((m) => used.has(m));
  }, [endpoints]);

  const [expandedTags, setExpandedTags] = useState<Set<string>>(new Set());

  useEffect(() => {
    setExpandedTags(new Set(grouped.keys()));
  }, [groupedKey, grouped]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const el = document.getElementById(WORKSPACE_SEARCH_INPUT_ID);
        if (el instanceof HTMLInputElement) {
          el.focus();
          el.select();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const asideRef = useRef<HTMLElement>(null);
  const drawerOpen = mobileOpen && !focusMode;
  const touchStart = useRef({ x: 0, y: 0 });

  // Drawer: Escape closes it; on open, bring the current endpoint into view.
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileSidebarOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const raf = window.requestAnimationFrame(() => {
      const current = asideRef.current?.querySelector<HTMLElement>('[aria-current="true"]');
      current?.scrollIntoView({ block: "nearest" });
    });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.cancelAnimationFrame(raf);
    };
  }, [drawerOpen, setMobileSidebarOpen]);

  const toggleTag = useCallback((tag: string) => {
    setExpandedTags((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  }, []);

  const collapseAllTags = useCallback(() => {
    setExpandedTags(new Set());
  }, []);

  const expandAllTags = useCallback(() => {
    setExpandedTags(new Set(grouped.keys()));
  }, [grouped]);

  const allTagsCollapsed =
    hasWorkspace && grouped.size > 0 && expandedTags.size === 0;

  const methodChipClass = useCallback((method: string) => {
    const m = method.toUpperCase();
    if (m === "GET") return styles.methodGet;
    if (m === "POST") return styles.methodPost;
    if (m === "PUT") return styles.methodPut;
    if (m === "PATCH") return styles.methodPatch;
    if (m === "DELETE") return styles.methodDelete;
    if (m === "HEAD") return styles.methodHead;
    if (m === "OPTIONS") return styles.methodOptions;
    return styles.methodOther;
  }, []);

  const sidebarTitle =
    hasWorkspace && specTitle && specTitle.trim().length > 0
      ? specTitle.trim()
      : t("workspace.workspaceLabel");

  const sidebarSubtitle = (() => {
    if (!hasWorkspace) return t("sidebar.specIdle");
    const v = specVersion?.trim();
    if (v && v.length > 0) {
      return t("sidebar.specVersion", {
        version: v.replace(/^v\s*/i, ""),
      });
    }
    return t("sidebar.loadedActive");
  })();

  return (
    <>
      {drawerOpen ? (
        <button
          type="button"
          className={styles.backdrop}
          aria-label={t("a11y.closeExplorer")}
          onClick={() => setMobileSidebarOpen(false)}
        />
      ) : null}
      <aside
        ref={asideRef}
        id="workspace-explorer"
        className={`${styles.aside} ${drawerOpen ? styles.open : ""} ${!hasWorkspace ? styles.asideHiddenDesktop : ""} ${hasWorkspace && focusMode ? styles.asideFocusMode : ""}`}
        aria-label={t("sidebar.apiExplorer")}
        aria-hidden={hasWorkspace && focusMode ? true : undefined}
        onTouchStart={(e) => {
          touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchEnd={(e) => {
          // A swipe to the left puts the drawer away.
          const dx = e.changedTouches[0].clientX - touchStart.current.x;
          const dy = e.changedTouches[0].clientY - touchStart.current.y;
          if (dx < -60 && -dx > 2 * Math.abs(dy)) setMobileSidebarOpen(false);
        }}
      >
        <div className={styles.head}>
          <div className={styles.headTop}>
            <div className={styles.headTitles}>
              <h2 className={styles.title} title={sidebarTitle}>
                {sidebarTitle}
              </h2>
              <p className={styles.versionLine} title={sidebarSubtitle}>
                {sidebarSubtitle}
              </p>
            </div>
          </div>
        </div>

        {hasWorkspace ? (
          <div className={styles.filtersPanel}>
            <div className={styles.searchWrap}>
              <MaterialIcon
                name="search"
                className={styles.searchIcon}
                size="sm"
              />
              <label htmlFor={WORKSPACE_SEARCH_INPUT_ID} className="srOnly">
                {t("sidebar.searchEndpoints")}
              </label>
              <input
                id={WORKSPACE_SEARCH_INPUT_ID}
                type="search"
                className={styles.searchInput}
                placeholder={t("sidebar.searchEndpoints")}
                value={endpointSearch}
                onChange={(e) => setEndpointSearch(e.target.value)}
                autoComplete="off"
              />
            </div>
            <div className={styles.chips} role="group" aria-label={t("sidebar.methodFilters")}>
              {methodsInSpec.map((m) => {
                const active = methodFilters.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    className={`${chipClass(styles.chip, m, active)} focusRing`}
                    aria-pressed={active}
                    onClick={() => toggleMethodFilter(m)}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {hasWorkspace && filtered.length > 0 ? (
          <div className={styles.collectionsToolbar}>
            <span className={styles.collectionsToolbarLabel}>
              {t("workspace.collectionsHeading")}
            </span>
            {grouped.size > 0 ? (
              <button
                type="button"
                className={`${styles.toolIcon} focusRing`}
                title={
                  allTagsCollapsed
                    ? t("workspace.expandAll")
                    : t("workspace.collapseAll")
                }
                aria-label={
                  allTagsCollapsed
                    ? t("workspace.expandAll")
                    : t("workspace.collapseAll")
                }
                onClick={() =>
                  allTagsCollapsed ? expandAllTags() : collapseAllTags()
                }
              >
                <MaterialIcon
                  name={allTagsCollapsed ? "unfold_more" : "unfold_less"}
                  size="sm"
                />
              </button>
            ) : null}
          </div>
        ) : null}

        <nav
          className={styles.scroll}
          aria-label={t("workspace.collectionsHeading")}
        >
          {!hasWorkspace ? (
            <p className={styles.empty}>{t("sidebar.emptyEndpoints")}</p>
          ) : filtered.length === 0 ? (
            <p className={styles.empty}>{t("sidebar.noMatchingEndpoints")}</p>
          ) : (
            Array.from(grouped.entries()).map(([tag, eps]) => {
              const expanded = expandedTags.has(tag);
              const tagActive = selectedCollectionTag === tag;
              return (
                <div key={tag} className={`t-acc ${styles.tagGroup}`} data-open={expanded}>
                  <div className={styles.tagGroupHead}>
                    <button
                      type="button"
                      className={`${styles.folderRow} focusRing`}
                      onClick={() => toggleTag(tag)}
                      aria-expanded={expanded}
                      aria-label={tag}
                    >
                      <span className="t-acc-chevron">
                        <MaterialIcon name="keyboard_arrow_down" size="sm" className={styles.chevron} />
                      </span>
                    </button>
                    <button
                      type="button"
                      className={`${styles.tagTitleBtn} focusRing ${tagActive ? styles.tagTitleActive : ""}`}
                      onClick={() => {
                        setSelectedCollectionTag(tag);
                        setExpandedTags((prev) => new Set(prev).add(tag));
                        setMobileSidebarOpen(false);
                      }}
                    >
                      <span className={styles.tagTitle}>{tag}</span>
                      <span className={styles.tagCountBadge} aria-hidden>
                        {eps.length}
                      </span>
                    </button>
                  </div>
                  <div className={`t-acc-panel ${styles.panel}`}>
                    <ul className={`t-acc-panel-inner ${styles.endpointList}`}>
                      {eps.map((ep) => {
                        const active = activeEndpoint?.id === ep.id;
                        return (
                          <li key={ep.id}>
                            <button
                              type="button"
                              className={`${styles.endpointRow} focusRing ${active ? styles.endpointRowActive : ""}`}
                              aria-current={active ? "true" : undefined}
                              title={`${ep.method.toUpperCase()} ${ep.path}`}
                              onClick={() => {
                                setActiveEndpoint(ep);
                                setSelectedCollectionTag(tag);
                                setMobileSidebarOpen(false);
                              }}
                            >
                              <span
                                className={`${styles.methodChip} ${methodChipClass(ep.method)}`}
                              >
                                {ep.method.toUpperCase()}
                              </span>
                              <span className={styles.endpointName}>
                                <bdi>{ep.path}</bdi>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              );
            })
          )}
        </nav>
      </aside>
    </>
  );
}
