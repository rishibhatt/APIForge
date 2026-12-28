"use client";

import { useEffect, useRef, useState } from "react";
import type { TranslateFn } from "@/context/LanguageContext";
import AiOrb from "@/components/ai/AiOrb";
import ThinkingLine from "@/components/ai/ThinkingLine";
import SendButton from "@/components/atomic/atoms/SendButton/SendButton";
import AuthHeaderFields from "@/components/atomic/molecules/AuthHeaderFields/AuthHeaderFields";
import FieldError from "@/components/atomic/molecules/FieldError/FieldError";
import { shake } from "@/lib/shake";
import { useWorkspaceStore } from "@/store/workspaceStore";
import styles from "./SpecUrlForm.module.css";

export const SAMPLE_SPECS = [
  { label: "Swagger Petstore", url: "https://petstore.swagger.io/" },
  { label: "Fake REST API", url: "https://fakerestapi.azurewebsites.net/index.html" },
] as const;

export interface SpecUrlFormProps {
  id: string;
  t: TranslateFn;
  isLoading: boolean;
  error: string | null;
  onForge: () => void;
  autoFocus?: boolean;
  /** "hero" is the 68px landing field; "default" (60px) suits secondary placements. */
  size?: "hero" | "default";
}

/** The one primary action on the marketing site: paste a spec URL, open the workspace. */
export default function SpecUrlForm({
  id,
  isLoading,
  error,
  onForge,
  autoFocus,
  size = "default",
}: SpecUrlFormProps) {
  const specUrlInput = useWorkspaceStore((s) => s.specUrlInput);
  const setSpecUrlInput = useWorkspaceStore((s) => s.setSpecUrlInput);
  const specAuthHeader = useWorkspaceStore((s) => s.specAuthHeader);
  const setSpecAuthHeader = useWorkspaceStore((s) => s.setSpecAuthHeader);
  const [authOpen, setAuthOpen] = useState(() => Boolean(specAuthHeader.value));
  const frameRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  /** Typing after a failure takes the error away; it described the old link. */
  const [edited, setEdited] = useState(false);
  const errorId = `${id}-error`;
  const progress = useWorkspaceStore((s) => s.parseProgress);
  const errorInfo = progress.phase === "error" ? progress.error : null;
  const phase = progress.phase;
  // The field itself is the progress: border fill, button state, and one line where the hint was.
  const busy = isLoading || phase === "fetching" || phase === "parsing" || phase === "done";
  const fill = phase === "done" ? 100 : phase === "parsing" ? 68 : busy ? 28 : 0;
  const busyLabel =
    phase === "done"
      ? progress.endpointCount != null
        ? `Found ${progress.endpointCount} endpoints`
        : "Spec read"
      : phase === "parsing"
        ? "Reading the endpoints"
        : "Fetching the spec";
  const problem = error && !busy && !edited ? errorInfo : null;

  useEffect(() => {
    if (busy) setEdited(false);
  }, [busy]);

  useEffect(() => {
    if (problem) shake(frameRef.current);
  }, [problem]);

  // A 401/403 from the docs page: open the header row so the fix is one paste away.
  const needsAuth = Boolean(errorInfo?.title.toLowerCase().includes("authentication"));
  useEffect(() => {
    if (needsAuth) setAuthOpen(true);
  }, [needsAuth]);

  useEffect(() => {
    if (!autoFocus) return;
    // Focus when arriving via "Open workspace" links (/#parse-api); never steal focus on a plain load.
    const focusIfTargeted = () => {
      if (window.location.hash === "#parse-api") inputRef.current?.focus({ preventScroll: true });
    };
    focusIfTargeted();
    window.addEventListener("hashchange", focusIfTargeted);
    return () => window.removeEventListener("hashchange", focusIfTargeted);
  }, [autoFocus]);

  return (
    <div className={`${styles.wrap} ${size === "hero" ? styles.hero : ""}`}>
      <div
        ref={frameRef}
        className={`t-input ${styles.frame} ${problem ? styles.frameError : ""} ${busy ? styles.frameBusy : ""}`}
        style={{ ["--p" as string]: fill }}
      >
        <form
          className={styles.form}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (busy) return;
            setEdited(false);
            onForge();
          }}
        >
          <AiOrb size={size === "hero" ? 44 : 36} state={busy ? "thinking" : "idle"} className={styles.orb} />
          <label htmlFor={id} className="srOnly">
            OpenAPI or Swagger URL
          </label>
          <input
            ref={inputRef}
            id={id}
            type="url"
            name="url"
            inputMode="url"
            autoComplete="url"
            spellCheck={false}
            placeholder="Paste your API docs link"
            className={styles.input}
            value={specUrlInput}
            onChange={(e) => {
              setSpecUrlInput(e.target.value);
              setEdited(true);
            }}
            aria-invalid={problem ? true : undefined}
            aria-describedby={problem ? errorId : undefined}
          />
          <SendButton label="Open spec" ready={Boolean(specUrlInput.trim())} state={phase === "done" ? "done" : busy ? "busy" : undefined} />
        </form>
      </div>
      {problem ? (
        <FieldError id={errorId} title={problem.title} hint={problem.fix} />
      ) : (
        <p className={styles.hint}>
          {busy ? <ThinkingLine text={busyLabel} /> : "Takes a Swagger UI page, or a direct link to JSON or YAML."}
        </p>
      )}
      {/* Only when the docs answered 401 or 403: most links never need it. */}
      {needsAuth || specAuthHeader.value ? (
        <AuthHeaderFields
          header={specAuthHeader}
          onChange={setSpecAuthHeader}
          open={authOpen}
          onOpenChange={setAuthOpen}
        />
      ) : null}
    </div>
  );
}
