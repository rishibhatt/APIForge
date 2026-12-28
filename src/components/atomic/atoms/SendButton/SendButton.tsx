import MaterialIcon from "@/components/atomic/atoms/Icon/MaterialIcon";
import styles from "./SendButton.module.css";

export interface SendButtonProps {
  /** What pressing it does; read aloud and shown on hover. */
  label: string;
  /** False while there is nothing to send: the button rests, quiet and disabled. */
  ready: boolean;
  state?: "busy" | "done";
  /** Without it the button submits its form. */
  onClick?: () => void;
  className?: string;
}

/** The round action at the end of every field that takes a link or a question. */
export default function SendButton({ label, ready, state, onClick, className = "" }: SendButtonProps) {
  return (
    <button
      type={onClick ? "button" : "submit"}
      className={`${styles.send} ${className} focusRing`}
      aria-label={label}
      title={label}
      aria-busy={state === "busy" || undefined}
      data-state={state}
      disabled={!ready || Boolean(state)}
      onClick={onClick}
    >
      {state === "done" ? (
        <MaterialIcon name="check" size="sm" />
      ) : state === "busy" ? null : (
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
          <path d="M9 15V3.5M4 8.5l5-5 5 5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}
