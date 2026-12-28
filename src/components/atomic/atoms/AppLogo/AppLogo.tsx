import { MARK_PARTS, WORDMARK_PATH, WORDMARK_VIEWBOX } from "@/constants/brand";

export interface AppLogoProps {
  /** Height in px. The colour follows the text colour. */
  size?: number;
  className?: string;
}

export default function AppLogo({ size = 28, className }: AppLogoProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="4 4 56 56" fill="currentColor" aria-hidden>
      {MARK_PARTS.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/** The name as artwork. `size` is the height of the capitals. Give the parent link its own accessible name. */
export function Wordmark({ size, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={className}
      style={size ? { height: (size * 95) / 70, width: "auto" } : undefined}
      viewBox={WORDMARK_VIEWBOX}
      fill="currentColor"
      aria-hidden
    >
      <path d={WORDMARK_PATH} />
    </svg>
  );
}
