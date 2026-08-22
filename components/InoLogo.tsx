/**
 * INO brand mark: the wordmark set inside a security shield, filled with the
 * aqua primary gradient. Pure inline SVG so it scales crisply, needs no image
 * asset, and inherits Manrope from the page for the lettering.
 *
 * Colors come from CSS tokens (var(--brand) etc.), so the mark re-skins with
 * the rest of the site from app/globals.css.
 *
 * Swap this for your official logo (drop an SVG/PNG in /public and use
 * next/image) whenever you have the final brand asset — the rest of the UI
 * references this component only, so it stays a one-file change.
 */
export function InoLogo({
  className = '',
  size = 44,
}: {
  className?: string;
  /** Shield height in px. Width follows the 48:54 aspect ratio. */
  size?: number;
}) {
  return (
    <span className={`ino-shieldmark ${className}`} role="img" aria-label="INO">
      <svg
        width={Math.round(size * (48 / 54))}
        height={size}
        viewBox="0 0 48 54"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="ino-shield-grad"
            x1="0"
            y1="0"
            x2="48"
            y2="54"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="var(--brand)" />
            <stop offset="1" stopColor="var(--brand-2)" />
          </linearGradient>
        </defs>
        {/* Shield body */}
        <path
          d="M24 2 L44 9 V24 C44 36.5 35.8 45.8 24 50 C12.2 45.8 4 36.5 4 24 V9 Z"
          fill="url(#ino-shield-grad)"
          stroke="var(--on-brand-line)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Top-light sheen so the shield reads dimensional, not flat */}
        <path
          d="M24 4.2 L41.8 10.4 V16 C36 13 30 11.5 24 11.5 C18 11.5 12 13 6.2 16 V10.4 Z"
          fill="var(--on-brand-a18)"
        />
        <text
          x="24"
          y="30"
          textAnchor="middle"
          fontSize="12.5"
          fontWeight="800"
          letterSpacing="0.8"
          fill="var(--on-brand)"
        >
          INO
        </text>
      </svg>
    </span>
  );
}
