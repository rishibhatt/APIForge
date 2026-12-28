"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { TranslateFn } from "@/context/LanguageContext";
import MaterialIcon from "@/components/atomic/atoms/Icon/MaterialIcon";
import EndpointStrip from "@/components/atomic/organisms/EndpointStrip/EndpointStrip";
import EditorChrome from "@/components/atomic/molecules/EditorChrome/EditorChrome";
import HighlightedCode from "@/components/atomic/molecules/HighlightedCode/HighlightedCode";
import SchemaInsightPanel from "@/components/atomic/organisms/SchemaInsightPanel/SchemaInsightPanel";
import WorkspaceAiChatDock from "@/components/atomic/organisms/WorkspaceAiChatDock/WorkspaceAiChatDock";
import {
  buildWorkspaceAssistantApiContext,
  type WorkspaceAssistantApiContext,
} from "@/lib/workspace-assistant-context";
import RunApiPanel from "@/components/atomic/organisms/WorkspaceCodePanel/RunApiPanel";
import { getScopedEndpoints, getScopeLabel } from "@/lib/endpoint-groups";
import { useTabsPill } from "@/hooks/useTabsPill";
import { useWorkspaceStore } from "@/store/workspaceStore";
import AiMarkdown from "@/components/ai/AiMarkdown";
import { copyWithToast, downloadText } from "@/components/ai/clipboard";
import { toast } from "@/components/providers/Toaster/toast";
import { buildIdePrompt } from "@/lib/groq-prompts";
import { generateTypes } from "@/lib/typegen";
import type { OutputTab } from "@/types/api";
import btn from "@/components/atomic/atoms/Button/Button.module.css";
import styles from "./WorkspaceCodePanel.module.css";

const TAB_ORDER: OutputTab[] = ["runApi", "typescript", "prompt"];

interface WorkspaceCodePanelProps {
  t: TranslateFn;
}

function tabLabelKey(tab: OutputTab): string {
  switch (tab) {
    case "typescript":
      return "workspace.tabs.typescript";
    case "prompt":
      return "workspace.tabs.aiPrompt";
    case "runApi":
      return "workspace.tabs.runApi";
    default:
      return "";
  }
}

function tabNeedsEndpointDisabled(id: OutputTab, endpointsCount: number): boolean {
  return id === "runApi" && endpointsCount === 0;
}

function ScopeSwitch({ t }: WorkspaceCodePanelProps) {
  const scope = useWorkspaceStore((s) => s.generationScope);
  const setScope = useWorkspaceStore((s) => s.setGenerationScope);
  const { listRef, pillRef } = useTabsPill(scope);
  return (
    <div ref={listRef} className={`t-tabs ${styles.tabList}`} role="group" aria-label={t("workspace.generationScopeAria")}>
      <span ref={pillRef} className="t-tabs-pill" aria-hidden />
      {(["endpoint", "collection"] as const).map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={scope === value}
          className={`t-tab ${styles.tab} focusRing`}
          onClick={() => setScope(value)}
        >
          {t(value === "endpoint" ? "workspace.levelEndpoint" : "workspace.levelCollection")}
        </button>
      ))}
    </div>
  );
}

export default function WorkspaceCodePanel({ t }: WorkspaceCodePanelProps) {
  const endpoints = useWorkspaceStore((s) => s.endpoints);
  const activeEndpoint = useWorkspaceStore((s) => s.activeEndpoint);
  const activeTab = useWorkspaceStore((s) => s.activeTab);
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTab);
  const generationScope = useWorkspaceStore((s) => s.generationScope);
  const setGenerationScope = useWorkspaceStore((s) => s.setGenerationScope);

  const tabs = useTabsPill(activeTab);
  const focusMode = useWorkspaceStore((s) => s.focusMode);
  const specTitle = useWorkspaceStore((s) => s.specTitle);
  const specVersion = useWorkspaceStore((s) => s.specVersion);
  const specSchemas = useWorkspaceStore((s) => s.specSchemas);
  const specServerUrls = useWorkspaceStore((s) => s.specServerUrls);
  const specSecuritySchemes = useWorkspaceStore((s) => s.specSecuritySchemes);

  const bodyRef = useRef<HTMLDivElement>(null);
  const scrollMemory = useRef<Partial<Record<OutputTab, number>>>({});
  const [copied, setCopied] = useState(false);
  const copyResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (generationScope === "api") {
      setGenerationScope("collection");
    }
  }, [generationScope, setGenerationScope]);

  useEffect(() => {
    setCopied(false);
    if (copyResetRef.current) {
      clearTimeout(copyResetRef.current);
      copyResetRef.current = null;
    }
  }, [activeTab]);

  useEffect(() => {
    return () => {
      if (copyResetRef.current) clearTimeout(copyResetRef.current);
    };
  }, []);

  const scoped = useMemo(
    () => getScopedEndpoints(endpoints, activeEndpoint, generationScope),
    [endpoints, activeEndpoint, generationScope],
  );

  const scopeLabel = useMemo(
    () => getScopeLabel(endpoints, activeEndpoint, generationScope, scoped),
    [endpoints, activeEndpoint, generationScope, scoped],
  );

  const primaryForFile = activeEndpoint ?? scoped[0] ?? null;
  /** Schema + AI payload generator: keep visible on every tab (not only Run API). */
  const showInsightRail = Boolean(primaryForFile && !focusMode);
  const narrowInsightRail = activeTab === "runApi";

  useLayoutEffect(() => {
    if (!bodyRef.current) return;
    if (activeTab === "runApi") return;
    const y = scrollMemory.current[activeTab] ?? 0;
    bodyRef.current.scrollTop = y;
  }, [activeTab]);

  // Nothing is written until the visitor asks for it. What they asked for stays until the spec changes.
  const [generated, setGenerated] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => setGenerated(new Set()), [endpoints]);
  const outputKey = `${activeTab}|${generationScope}|${activeEndpoint?.id ?? ""}`;
  const isGenerated = generated.has(outputKey);

  // Both outputs come from the spec itself: complete for any number of endpoints, no AI request.
  const displayText = useMemo(() => {
    if (scoped.length === 0 || !isGenerated) return "";
    if (activeTab === "typescript") return `${generateTypes(scoped, specSchemas).code}\n`;
    if (activeTab === "prompt")
      return buildIdePrompt(
        scoped,
        { specTitle: specTitle ?? undefined, serverUrls: specServerUrls, securitySchemes: specSecuritySchemes ?? undefined },
        specSchemas,
      );
    return "";
  }, [activeTab, scoped, isGenerated, specSchemas, specTitle, specServerUrls, specSecuritySchemes]);

  const lines = useMemo(
    () => (displayText ? displayText.split("\n").length : 0),
    [displayText],
  );
  const chars = displayText.length;

  const fileSlug = useMemo(() => {
    if (!primaryForFile) return "output";
    const s = primaryForFile.path
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    return s || "output";
  }, [primaryForFile]);

  /** What the output covers: "POST /pet" for one operation, the scope label for a collection. */
  const operationLabel = useMemo(() => {
    if (generationScope === "endpoint" && primaryForFile) {
      return `${primaryForFile.method.toUpperCase()} ${primaryForFile.path}`;
    }
    return scopeLabel;
  }, [generationScope, primaryForFile, scopeLabel]);

  const downloadName = useMemo(() => {
    const base = generationScope === "endpoint" ? fileSlug : "collection";
    return activeTab === "prompt"
      ? `${base}-prompt.md`
      : `${base}.ts`;
  }, [generationScope, fileSlug, activeTab]);

  const outputName = activeTab === "prompt" ? "AI prompt" : "TypeScript";
  const onSelectTab = useCallback(
    (id: OutputTab) => {
      if (bodyRef.current) {
        scrollMemory.current[activeTab] = bodyRef.current.scrollTop;
      }
      setActiveTab(id);
    },
    [activeTab, setActiveTab],
  );

  const onCopy = useCallback(async () => {
    if (!displayText) return;
    const ok = await copyWithToast(displayText, outputName);
    if (!ok) return;
    if (copyResetRef.current) clearTimeout(copyResetRef.current);
    setCopied(true);
    copyResetRef.current = setTimeout(() => {
      setCopied(false);
      copyResetRef.current = null;
    }, 2000);
  }, [displayText, outputName]);

  const onDownload = useCallback(() => {
    if (!displayText) return;
    const ok = downloadText(
      downloadName,
      displayText,
      activeTab === "prompt" ? "text/markdown" : "text/typescript",
    );
    if (ok) toast.success(`Saved ${downloadName}`, { id: "ai-download", duration: 2500 });
    else toast.error("Couldn't save the file", { description: "Copy the output instead.", id: "ai-download" });
  }, [displayText, downloadName, activeTab]);

  const showCodeBody = activeTab === "typescript" || activeTab === "prompt";

  const bodyPlaceholder = (() => {
    if (endpoints.length === 0) return t("workspace.selectEndpoint");
    if (scoped.length === 0) return t("workspace.scopedEmpty");
    return null;
  })();

  const showAssistant = endpoints.length > 0 && scoped.length > 0;

  const assistantApiContext: WorkspaceAssistantApiContext = useMemo(
    () =>
      buildWorkspaceAssistantApiContext({
        specTitle,
        specVersion,
        endpoints,
        activeEndpoint,
        activeTabLabel: t(tabLabelKey(activeTab)),
        scopeLabel,
        defaultSpecName: t("workspace.workspaceLabel"),
      }),
    [specTitle, specVersion, endpoints, activeEndpoint, activeTab, scopeLabel, t],
  );

  const copyLabel = copied ? t("workspace.copied") : t("workspace.copy");

  const editorActions = displayText ? (
    <>
      <button
        type="button"
        className={`${btn.btn} ${btn.ghost} ${btn.sm} focusRing ${copied ? styles.chromeActionBtnCopied : ""}`}
        onClick={() => void onCopy()}
        disabled={!displayText}
        aria-label={`${copyLabel} ${outputName}`}
      >
        <span className="t-icon-swap" data-state={copied ? "b" : "a"} aria-hidden>
          <span className="t-icon" data-icon="a">
            <MaterialIcon name="content_copy" size="xs" />
          </span>
          <span className="t-icon" data-icon="b">
            <MaterialIcon name="check" size="xs" />
          </span>
        </span>
        <span className={styles.chromeActionLabel}>{copyLabel}</span>
      </button>
      <button
        type="button"
        className={`${btn.btn} ${btn.ghost} ${btn.sm} focusRing`}
        onClick={onDownload}
        disabled={!displayText}
        aria-label={`Download ${downloadName}`}
      >
        <MaterialIcon name="download" size="xs" />
        <span className={styles.chromeActionLabel}>Download</span>
      </button>
    </>
  ) : null;

  return (
    <div
      id="workspace-code"
      className={`${styles.wrap} ${focusMode ? styles.wrapFocus : ""}`}
    >
      {activeEndpoint ? (
        <div className={styles.endpointSummary}>
          <EndpointStrip
            t={t}
            endpoint={activeEndpoint}
            className={styles.endpointSummaryStrip}
          />
        </div>
      ) : null}

      <div
        className={`${styles.toolbar} ${activeTab === "runApi" ? styles.toolbarRunApiOnly : ""}`}
      >
        <div ref={tabs.listRef} className={`t-tabs ${styles.tabList}`} role="tablist" aria-label={t("workspace.previewAria")}>
          <span ref={tabs.pillRef} className="t-tabs-pill" aria-hidden />
          {TAB_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              disabled={tabNeedsEndpointDisabled(id, endpoints.length)}
              className={`t-tab ${styles.tab} focusRing`}
              onClick={() => onSelectTab(id)}
            >
              {t(tabLabelKey(id))}
            </button>
          ))}
        </div>
        {activeTab === "typescript" || activeTab === "prompt" ? (
          <ScopeSwitch t={t} />
        ) : null}
      </div>

      <div
        className={`${styles.workspaceGrid} ${focusMode ? styles.workspaceGridFocus : ""} ${showInsightRail ? styles.workspaceGridWithInsight : ""} ${showInsightRail && narrowInsightRail ? styles.workspaceGridRunSplit : ""}`}
      >
        <div className={`${styles.editor} ${activeTab === "runApi" ? styles.editorFlat : ""}`}>
          {showCodeBody ? (
            <>
              <EditorChrome
                fileLabel={operationLabel}
                fileMeta={activeTab === "prompt" ? "Markdown" : "TypeScript"}
                actions={editorActions}
              />
            </>
          ) : null}

          <div
            ref={bodyRef}
            className={`${styles.body} ${activeTab === "runApi" ? styles.bodyRunApi : ""} ${showCodeBody ? styles.bodyStream : ""} ${activeTab === "typescript" ? styles.bodyTsForge : ""} ${activeTab === "prompt" && showCodeBody ? styles.bodyPrompt : ""}`}
          >
            {bodyPlaceholder ? (
              <p className={styles.placeholder}>{bodyPlaceholder}</p>
            ) : activeTab === "runApi" ? (
              <RunApiPanel t={t} />
            ) : !displayText ? (
              <div className={styles.generate}>
                <h3 className={styles.generateTitle}>
                  {activeTab === "prompt" ? "AI prompt" : "TypeScript types"} for <span>{operationLabel}</span>
                </h3>
                <p className={styles.generateText}>
                  {activeTab === "prompt"
                    ? "One prompt with the endpoint, its types and the rules. Paste it into Cursor, Claude or Copilot."
                    : "Interfaces for the payload, the response and the errors. Paste them into your IDE."}
                </p>
                <button
                  type="button"
                  className={`${btn.btn} ${btn.ai} ${btn.md} t-lit focusRing`}
                  onClick={() => setGenerated((prev) => new Set(prev).add(outputKey))}
                >
                  {activeTab === "prompt" ? "Generate prompt" : "Generate types"}
                </button>
                <p className={styles.generateNote}>Written from the spec. Uses no AI requests.</p>
              </div>
            ) : activeTab === "typescript" ? (
              <HighlightedCode
                key={outputKey}
                code={displayText}
                language="typescript"
                className={`${styles.highlighted} t-write`}
                skin="forgeTs"
              />
            ) : (
              <AiMarkdown key={outputKey} source={displayText} className={`${styles.promptMd} t-write`} />
            )}
          </div>

          {displayText ? (
            <div className={styles.footer}>
              <div className={styles.footerGroup}>
                <span className={styles.stats}>{t("workspace.stats", { lines, chars })}</span>
              </div>
              <span className={styles.stats}>Written from the spec. Uses no AI requests.</span>
            </div>
          ) : null}
        </div>
        {showInsightRail && primaryForFile ? (
          <div className={styles.insight}>
            <SchemaInsightPanel
              t={t}
              endpoint={primaryForFile}
              compact={narrowInsightRail}
              showRequestBodySection={activeTab === "runApi"}
            />
          </div>
        ) : null}
      </div>

      {showAssistant ? (
        <WorkspaceAiChatDock t={t} apiContext={assistantApiContext} />
      ) : null}
    </div>
  );
}
