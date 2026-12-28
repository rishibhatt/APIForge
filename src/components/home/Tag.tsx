import type { Method } from "./data";
import s from "./Home.module.css";

export function Tag({ method }: { method: Method }) {
  return (
    <span className={s.tag} data-method={method}>
      {method}
    </span>
  );
}
