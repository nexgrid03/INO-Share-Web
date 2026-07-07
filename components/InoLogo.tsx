/**
 * INO brand wordmark. Pure SVG so it scales crisply and needs no image asset.
 * The "O" is rendered as a green→blue ring to reflect the brand palette.
 *
 * Swap this for your official logo (drop an SVG/PNG in /public and use next/image)
 * whenever you have the final brand asset — the rest of the UI references this
 * component only, so it's a one-file change.
 */
export function InoLogo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} aria-label="INO">
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="ino-ring" x1="0" y1="0" x2="32" y2="32">
            <stop offset="0%" stopColor="#12b76a" />
            <stop offset="100%" stopColor="#0ea5e9" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="9" fill="url(#ino-ring)" />
        <circle cx="16" cy="16" r="7.5" fill="none" stroke="white" strokeWidth="3" />
        <circle cx="16" cy="16" r="2.5" fill="white" />
      </svg>
      <span className="text-xl font-extrabold tracking-tight text-slate-900">
        INO
      </span>
    </span>
  );
}
