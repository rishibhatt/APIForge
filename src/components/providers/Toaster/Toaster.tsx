"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import MaterialIcon from "@/components/atomic/atoms/Icon/MaterialIcon";
import { subscribeToasts, toast, type ToastItem } from "./toast";
import styles from "./Toaster.module.css";

function ToastCard({ item }: { item: ToastItem }) {
  const [paused, setPaused] = useState(false);
  const [state, setState] = useState<"" | "is-open">("");
  const leaving = useRef(false);
  const latest = useRef(item.createdAt);
  latest.current = item.createdAt;
  const remaining = useRef(item.duration);

  useEffect(() => {
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => setState("is-open"));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const dismiss = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    setState("");
    const ms = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--toast-close")) || 250;
    // A toast replaced under the same id while it leaves comes back.
    const createdAt = item.createdAt;
    window.setTimeout(() => {
      leaving.current = false;
      if (latest.current === createdAt) toast.dismiss(item.id);
      else setState("is-open");
    }, ms);
  }, [item.id, item.createdAt]);
  const startedAt = useRef(Date.now());

  // Auto-dismiss that pauses while hovered or focused, and restarts when the toast is replaced.
  useEffect(() => {
    remaining.current = item.duration;
    startedAt.current = Date.now();
  }, [item.createdAt, item.duration]);

  useEffect(() => {
    if (!item.duration || paused) return;
    startedAt.current = Date.now();
    const timer = window.setTimeout(dismiss, remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt.current));
    };
  }, [dismiss, item.duration, paused]);

  const action = item.action;
  return (
    <li
      className={`t-toast ${state} ${styles.toast} ${styles[item.kind]}`}
      role={item.kind === "error" ? "alert" : "status"}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className={styles.ball} aria-hidden>
        {item.kind === "success" ? <MaterialIcon name="check" size="xs" /> : item.kind === "info" ? "i" : "!"}
      </span>
      <div className={styles.body}>
        <p className={styles.title}>{item.title}</p>
        {item.description ? <p className={styles.description}>{item.description}</p> : null}
      </div>
      {action ? (
        action.href ? (
          <Link
            href={action.href}
            className={styles.action}
            onClick={() => {
              action.onClick?.();
              dismiss();
            }}
          >
            {action.label}
          </Link>
        ) : (
          <button
            type="button"
            className={styles.action}
            onClick={() => {
              action.onClick?.();
              dismiss();
            }}
          >
            {action.label}
          </button>
        )
      ) : null}
      <button type="button" className={styles.close} onClick={dismiss} aria-label="Dismiss notification">
        <MaterialIcon name="close" size="xs" />
      </button>
    </li>
  );
}

/** Mount once in the root layout. Bottom centre, above the phone bar in the workspace. */
export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => subscribeToasts(setItems), []);

  return (
    <ol className={styles.region} aria-label="Notifications">
      {items.map((item) => (
        <ToastCard key={item.id} item={item} />
      ))}
    </ol>
  );
}
