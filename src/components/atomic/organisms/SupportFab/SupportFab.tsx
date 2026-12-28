"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import MaterialIcon from "@/components/atomic/atoms/Icon/MaterialIcon";
import { useWorkspaceStore } from "@/store/workspaceStore";
import styles from "./SupportFab.module.css";

const DISMISS_KEY = "apiforge-support-fab-dismissed";

function readDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

/** Floating "Support APIForge" button, bottom-right on every page except "/" (its footer has the link). */
export default function SupportFab() {
  const pathname = usePathname();
  const modalOpen = useWorkspaceStore((s) => s.supportModalOpen);
  const toggleSupportModal = useWorkspaceStore((s) => s.toggleSupportModal);

  const [ready, setReady] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [away, setAway] = useState(false);

  useEffect(() => {
    setDismissed(readDismissed());
    setReady(true);
  }, []);

  useEffect(() => {
    // Reading down moves it out of the text; scrolling back up brings it in. Phones have no margin for it, so it starts away.
    setAway(window.matchMedia("(max-width: 640px)").matches);
    let last = window.scrollY;
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      if (Math.abs(y - last) < 8) return;
      setAway(y > last);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const onDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* storage blocked: hidden until reload */
    }
  };

  if (!ready || dismissed || pathname === "/") return null;

  // While the modal is open the button stays mounted (hidden) so the modal can return focus to it.

  return (
    <div className={`${styles.fab} ${away ? styles.away : ""} ${modalOpen ? styles.hidden : ""}`}>
      <button
        type="button"
        className={styles.button}
        onClick={toggleSupportModal}
        aria-haspopup="dialog"
        aria-label="Support APIForge"
      >
        <span className={styles.heart} aria-hidden>
          <MaterialIcon name="favorite" size="sm" />
        </span>
        <span className={styles.label} aria-hidden>
          <span>Support APIForge</span>
        </span>
      </button>
      <button
        type="button"
        className={styles.dismiss}
        onClick={onDismiss}
        aria-label="Hide support button for this session"
      >
        <MaterialIcon name="close" size="xs" />
      </button>
    </div>
  );
}
