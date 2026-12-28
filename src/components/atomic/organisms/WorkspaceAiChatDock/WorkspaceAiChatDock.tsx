"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { TranslateFn } from "@/context/LanguageContext";
import MaterialIcon from "@/components/atomic/atoms/Icon/MaterialIcon";
import AiOrb from "@/components/ai/AiOrb";
import WorkspaceAiAssistant from "@/components/atomic/organisms/WorkspaceAiAssistant/WorkspaceAiAssistant";
import { usePresence } from "@/hooks/usePresence";
import { SUPPORT_PATH } from "@/lib/ai/usage-types";
import type { WorkspaceAssistantApiContext } from "@/lib/workspace-assistant-context";
import styles from "./WorkspaceAiChatDock.module.css";

interface WorkspaceAiChatDockProps {
  t: TranslateFn;
  apiContext: WorkspaceAssistantApiContext;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function WorkspaceAiChatDock({
  t,
  apiContext,
}: WorkspaceAiChatDockProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { mounted: shown, state } = usePresence(open, "--panel-close-dur");
  const titleId = useId();
  const fabRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => setMounted(true), []);

  const close = useCallback(() => setOpen(false), []);

  const openDock = useCallback(() => {
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key !== "Tab") return;
      const root = sheetRef.current;
      if (!root) return;
      const nodes = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (n) => n.offsetParent !== null,
      );
      if (nodes.length === 0) return;
      const first = nodes[0]!;
      const last = nodes[nodes.length - 1]!;
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !root.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !root.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Put the caret in the prompt as soon as the sheet opens; hand focus back to the button on close.
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      const id = window.setTimeout(() => {
        const el = document.getElementById("workspace-assistant-input");
        if (el instanceof HTMLTextAreaElement) el.focus();
      }, 0);
      return () => window.clearTimeout(id);
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      const id = window.requestAnimationFrame(() => fabRef.current?.focus());
      return () => window.cancelAnimationFrame(id);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Keep the sheet above the on-screen keyboard on phones.
  useEffect(() => {
    if (!open) return;
    const vv = window.visualViewport;
    const el = sheetRef.current;
    if (!vv || !el) return;
    const sync = () => {
      const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      el.style.setProperty("--dock-kb", `${Math.round(kb)}px`);
      el.style.setProperty("--dock-vh", `${Math.round(vv.height)}px`);
    };
    sync();
    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);
    return () => {
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);
    };
  }, [open]);

  const button = (
    <button
      ref={fabRef}
      type="button"
      className={`${styles.fab} t-lit focusRing`}
      onClick={openDock}
      aria-expanded={open}
      aria-haspopup="dialog"
      aria-label="Ask AI about this endpoint"
    >
      <AiOrb size={48} className={styles.fabOrb} />
      <span className={styles.fabLabel}>
        <span>
          Ask AI<span className={styles.fabMore}> about this endpoint</span>
        </span>
      </span>
    </button>
  );

  const dock = (
    <>
      {open ? null : button}

      {shown ? (
        <>
          <button
            type="button"
            className={styles.backdrop}
            data-state={state}
            aria-label={t("workspace.assistant.closeBackdrop")}
            onClick={close}
            tabIndex={-1}
          />
          <div
            ref={sheetRef}
            className={`t-panel-slide ${styles.sheet}`}
            data-open={state === "is-open"}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
          >
            <div className={styles.sheetHeader}>
              <div className={styles.sheetTitleRow}>
                <AiOrb size={36} still />
                <div className={styles.titleStack}>
                  <h2 id={titleId} className={styles.sheetTitle}>
                    APIForge Assistant
                  </h2>
                  <Link href={SUPPORT_PATH} className={`${styles.modelChip} focusRing`}>
                    Free model
                  </Link>
                </div>
              </div>
              <button
                type="button"
                className={`${styles.sheetClose} focusRing`}
                onClick={close}
                aria-label={t("workspace.assistant.closeFab")}
              >
                <MaterialIcon name="close" size="sm" />
              </button>
            </div>
            <div className={styles.sheetBody}>
              <WorkspaceAiAssistant t={t} apiContext={apiContext} variant="sheet" />
            </div>
          </div>
        </>
      ) : null}
    </>
  );

  if (!mounted) return null;
  return createPortal(dock, document.body);
}
