"use client";

import { useCallback, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import MaterialIcon from "@/components/atomic/atoms/Icon/MaterialIcon";
import UpiCard from "@/components/support/UpiCard";
import { usePresence } from "@/hooks/usePresence";
import { SUPPORT_PATH } from "@/lib/ai/usage-types";
import { BUY_ME_A_COFFEE_URL, GITHUB_REPO_URL } from "@/lib/support/links";
import { useWorkspaceStore } from "@/store/workspaceStore";
import styles from "./SupportModal.module.css";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function SupportModal() {
  const open = useWorkspaceStore((s) => s.supportModalOpen);
  const setOpen = useWorkspaceStore((s) => s.setSupportModalOpen);
  const { mounted, state } = usePresence(open, "--modal-close-dur");
  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const onClose = useCallback(() => setOpen(false), [setOpen]);

  // Lock page scroll while open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Escape closes; Tab stays inside the dialog.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const nodes = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Move focus in on open, give it back on close.
  useEffect(() => {
    if (!open) return;
    returnFocusRef.current = document.activeElement as HTMLElement | null;
    const tmr = window.setTimeout(() => panelRef.current?.focus(), 0);
    return () => {
      clearTimeout(tmr);
      returnFocusRef.current?.focus?.();
    };
  }, [open]);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div
      className={styles.backdrop}
      data-state={state}
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={`t-modal ${state} ${styles.panel}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="support-modal-title"
        aria-describedby="support-modal-desc"
        tabIndex={-1}
      >
        <header className={`dark ${styles.header}`}>
          <h2 id="support-modal-title" className={styles.title}>
            Keep the AI free
          </h2>
          <p id="support-modal-desc" className={styles.subtitle}>
            APIForge is open source and runs on free models. What you give pays for model usage and hosting.
          </p>
          <button type="button" className={`${styles.close} focusRing`} onClick={onClose} aria-label="Close support dialog">
            <MaterialIcon name="close" size="sm" />
          </button>
        </header>

        <div className={styles.body}>
          <a href={BUY_ME_A_COFFEE_URL} target="_blank" rel="noopener noreferrer" className={`${styles.coffee} focusRing`}>
            Buy me a coffee
            <MaterialIcon name="open_in_new" size="xs" />
          </a>
          <p className={styles.or}>or pay by UPI</p>
          <UpiCard />
        </div>

        <footer className={styles.footer}>
          <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" className={styles.footerLink}>
            Help with code instead
          </a>
          <a href={SUPPORT_PATH} className={styles.footerLink}>
            Why is there an AI limit?
          </a>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
