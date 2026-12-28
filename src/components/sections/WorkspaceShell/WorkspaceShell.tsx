"use client";

import { useCallback } from "react";
import dynamic from "next/dynamic";
import { useLanguage } from "@/hooks/useLanguage";
import { useSwaggerParser } from "@/hooks/useSwaggerParser";
import { useWorkspaceStore } from "@/store/workspaceStore";
import HomePage from "@/components/home/HomePage";
import WorkspaceSidebar from "@/components/atomic/organisms/WorkspaceSidebar/WorkspaceSidebar";
import shell from "./WorkspaceShell.module.css";

// Workspace-only UI loads on demand so the landing page ships less JavaScript.
const WorkspaceCodePanel = dynamic(
  () => import("@/components/atomic/organisms/WorkspaceCodePanel/WorkspaceCodePanel"),
);
const WorkspaceHeader = dynamic(
  () => import("@/components/atomic/organisms/WorkspaceHeader/WorkspaceHeader"),
);
const MobileBottomNav = dynamic(
  () => import("@/components/atomic/organisms/MobileBottomNav/MobileBottomNav"),
);
const QualityScoreModal = dynamic(
  () => import("@/components/atomic/organisms/WorkspaceQualityScore/QualityScoreModal"),
);

export default function WorkspaceShell() {
  const { t } = useLanguage();
  const endpoints = useWorkspaceStore((s) => s.endpoints);
  const specUrlInput = useWorkspaceStore((s) => s.specUrlInput);
  const setSpecUrlInput = useWorkspaceStore((s) => s.setSpecUrlInput);
  const { parseUrl, selectSpec, isLoading, error } = useSwaggerParser();

  const workspaceVisible = endpoints.length > 0;
  const focusMode = useWorkspaceStore((s) => s.focusMode);

  const onForge = useCallback(() => {
    void parseUrl(specUrlInput);
  }, [parseUrl, specUrlInput]);

  const onSelectSampleUrl = useCallback(
    (url: string) => {
      setSpecUrlInput(url);
      void parseUrl(url);
    },
    [parseUrl, setSpecUrlInput]
  );

  if (!workspaceVisible) {
    return (
      <HomePage t={t} isLoading={isLoading} error={error} onForge={onForge} onOpenSpec={onSelectSampleUrl} />
    );
  }

  const mainClass = [shell.main, shell.withWorkspaceMobile, focusMode ? shell.mainFocus : ""].filter(Boolean).join(" ");

  return (
    <div className={`${shell.shell} ${shell.workspaceShell} ${focusMode ? shell.focusMode : ""}`}>
      <WorkspaceHeader
        t={t}
        hasWorkspace
        isParsing={isLoading}
        parseError={error}
        onParse={onForge}
        onSelectSpec={(url) => void selectSpec(url)}
      />
      <WorkspaceSidebar t={t} hasWorkspace />
      <main className={mainClass}>
        <div className={shell.workspaceMain}>
          <div className={`${shell.workspaceChrome} ${shell.workspaceChromeNoCollection}`}>
            <div className={shell.workspaceEngine}>
              <WorkspaceCodePanel t={t} />
            </div>
          </div>
        </div>
      </main>
      <QualityScoreModal t={t} />
      {!focusMode ? <MobileBottomNav t={t} hasWorkspace /> : null}
    </div>
  );
}
