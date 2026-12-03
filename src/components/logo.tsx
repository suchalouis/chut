/** Nom de l'application. */
export const APP_NAME = "Chut.";

/**
 * Logo « Chut. » : une bulle de dialogue rouge à trois points. `dots` est la
 * couleur des points (par défaut celle des cartes, pour se fondre dans le fond).
 */
export function ChutLogo({
  size = 28,
  dots = "var(--card)",
  bubble = "var(--accent)",
  animated = false,
  className,
}: {
  size?: number | string;
  dots?: string;
  /** Couleur de la bulle (blanche sur fond rouge). */
  bubble?: string;
  /** Les trois points « chuchotent » (voir `.dot` dans globals.css). */
  animated?: boolean;
  className?: string;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M4 3.5h16a2.5 2.5 0 0 1 2.5 2.5v9a2.5 2.5 0 0 1-2.5 2.5h-9l-5 4.5v-4.5H4A2.5 2.5 0 0 1 1.5 15V6A2.5 2.5 0 0 1 4 3.5Z"
        fill={bubble}
      />
      <circle cx="7.5" cy="10.5" r="1.5" fill={dots} className={animated ? "dot" : undefined} />
      <circle cx="12" cy="10.5" r="1.5" fill={dots} className={animated ? "dot dot-2" : undefined} />
      <circle cx="16.5" cy="10.5" r="1.5" fill={dots} className={animated ? "dot dot-3" : undefined} />
    </svg>
  );
}

/** Les trois points de la bulle, seuls : l'indicateur d'attente de l'app. */
export function Whisper({ color = "var(--accent)" }: { color?: string }) {
  return (
    <span className="inline-flex gap-1.5" aria-hidden="true">
      {[1, 2, 3].map((n) => (
        <span
          key={n}
          className={`dot ${n > 1 ? `dot-${n}` : ""} size-2.5 rounded-full`}
          style={{ background: color }}
        />
      ))}
    </span>
  );
}
