import styles from "./FieldError.module.css";

export interface FieldErrorProps {
  id: string;
  title: string;
  /** The step that fixes it. */
  hint: string;
  /** Short original message, for the curious. */
  detail?: string;
}

/** What went wrong with a field, right under it, with the way out. Never paired with a toast. */
export default function FieldError({ id, title, hint, detail }: FieldErrorProps) {
  return (
    <div id={id} className={styles.note} role="alert">
      <span className={styles.ball} aria-hidden>
        !
      </span>
      <div>
        <p className={styles.title}>{title}</p>
        <p className={styles.hint}>{hint}</p>
        {detail ? <p className={styles.detail}>Server said: {detail}</p> : null}
      </div>
    </div>
  );
}
