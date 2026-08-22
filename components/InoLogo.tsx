/**
 * INO brand mark + wordmark. Pure SVG so it scales crisply and needs no asset.
 *
 * The mark is the design system's canonical 40x40 rounded square (12px radius)
 * filled with --grad-primary, a white glyph, and a 1px rgba(255,255,255,0.55)
 * inner stroke — see `.ino-brandmark` in globals.css. The glyph itself is the
 * "O" ring, drawn in currentColor so it inherits the on-brand white.
 *
 * Swap this for your official logo (drop an SVG/PNG in /public and use
 * next/image) whenever you have the final brand asset — the rest of the UI
 * references this component only, so it stays a one-file change.
 */
export function InoLogo({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-3 ${className}`}
      aria-label="INO"
    >
      <span className="ino-brandmark">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="12"
            cy="12"
            r="7"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.75"
          />
          <circle cx="12" cy="12" r="2.25" fill="currentColor" />
        </svg>
      </span>
      <span className="t-section text-ink">INO</span>
    </span>
  );
}
