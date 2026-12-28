"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { shake } from "@/lib/shake";
import AiOrb from "@/components/ai/AiOrb";
import ThinkingLine from "@/components/ai/ThinkingLine";
import SendButton from "@/components/atomic/atoms/SendButton/SendButton";
import FieldError from "@/components/atomic/molecules/FieldError/FieldError";
import { describeParseError, type ParseErrorInfo } from "@/lib/parse-error-info";
import { getSpecUrlValidationError, withScheme } from "@/lib/validate-swagger-url";
import { SAMPLE_SPECS } from "../HeroSection/SpecUrlForm";
import field from "../HeroSection/SpecUrlForm.module.css";
import styles from "./ToolSpecForm.module.css";

export interface ToolSpecFormProps {
  id: string;
  /** Button name; names what happens next. */
  cta?: string;
}

/**
 * The landing page's command-bar field, for the product pages. Visuals live in SpecUrlForm.module.css
 * so the two stay identical; this component only validates and hands the URL to the workspace (`/?spec=`).
 */
export default function ToolSpecForm({ id, cta = "Open workspace" }: ToolSpecFormProps) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [problem, setProblem] = useState<ParseErrorInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const errorId = `${id}-error`;

  const open = (url: string) => {
    setBusy(true);
    router.push(`/?spec=${encodeURIComponent(url)}`);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const url = withScheme(value);
    const invalid = getSpecUrlValidationError(url);
    if (invalid) {
      setProblem(describeParseError(invalid));
      shake(frameRef.current);
      return;
    }
    open(url);
  };

  return (
    <div className={`${field.wrap} ${field.hero} ${styles.wrap}`}>
      <div
        ref={frameRef}
        className={`t-input ${field.frame} ${problem ? field.frameError : ""} ${busy ? field.frameBusy : ""}`}
        style={{ ["--p" as string]: busy ? 68 : 0 }}
      >
        <form className={field.form} onSubmit={onSubmit} noValidate>
          <AiOrb size={44} state={busy ? "thinking" : "idle"} className={field.orb} />
          <label htmlFor={id} className="srOnly">
            OpenAPI or Swagger URL
          </label>
          <input
            id={id}
            type="url"
            name="url"
            inputMode="url"
            autoComplete="url"
            spellCheck={false}
            placeholder="Paste your API docs link"
            className={field.input}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setProblem(null);
            }}
            aria-invalid={problem ? true : undefined}
            aria-describedby={problem ? errorId : undefined}
          />
          <SendButton label={cta} ready={Boolean(value.trim())} state={busy ? "busy" : undefined} />
        </form>
      </div>
      {problem ? (
        <FieldError id={errorId} title={problem.title} hint={problem.fix} />
      ) : (
        <p className={field.hint}>
          {busy ? <ThinkingLine text="Opening the workspace" /> : "Takes a Swagger UI page, or a direct link to JSON or YAML."}
        </p>
      )}

      <div className={styles.samples} role="group" aria-label="Sample specs">
        {SAMPLE_SPECS.map((spec) => (
          <Link
            key={spec.url}
            className={styles.chip}
            href={`/?spec=${encodeURIComponent(spec.url)}`}
            prefetch={false}
            aria-disabled={busy || undefined}
          >
            <AiOrb size={18} still />
            Try {spec.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
