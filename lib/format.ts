/** Small, dependency-free formatting helpers used across the UI. */

/** Human-readable file size, e.g. 1536 -> "1.5 KB". */
export function formatBytes(bytes?: number): string {
  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value >= 10 || i === 0 ? Math.round(value) : value.toFixed(1)} ${units[i]}`;
}

/** Short file-type label from a MIME type or filename, e.g. "PDF", "JPG". */
export function fileKind(name: string, mimeType?: string): string {
  const ext = name.includes('.') ? name.split('.').pop()! : '';
  if (ext) return ext.toUpperCase();
  if (mimeType) {
    const sub = mimeType.split('/')[1] ?? mimeType;
    return sub.replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase();
  }
  return 'FILE';
}

/** Format an ISO timestamp as a readable date, e.g. "7 Jul 2026, 5:30 PM". */
export function formatDateTime(iso?: string): string {
  if (!iso) return '';
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return '';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ms));
}

export interface Countdown {
  expired: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
}

/** Compute remaining time from now until an ISO expiry timestamp. */
export function computeCountdown(expiresAt: string | undefined, nowMs: number): Countdown {
  const target = expiresAt ? Date.parse(expiresAt) : NaN;
  const totalMs = Number.isNaN(target) ? 0 : Math.max(0, target - nowMs);
  const expired = !Number.isNaN(target) && totalMs <= 0;
  const totalSeconds = Math.floor(totalMs / 1000);
  return {
    expired,
    totalMs,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

/**
 * Coerce the backend's `viewSeconds` into the on-screen time limit.
 *
 * Contract:
 *   > 0            -> that many seconds on screen, then destroy
 *   0              -> NO limit; the document stays until the viewer closes it
 *   missing / NaN  -> 0 (no limit)
 *
 * The missing case matters: an older backend that does not send the field must
 * degrade to today's unlimited behaviour, NOT to a zero-second window that
 * burns the document the instant it renders. Anything unparseable, negative or
 * non-finite therefore collapses to 0 rather than to "expire immediately".
 *
 * Lives here (not in lib/supabase.ts, which is `server-only`) so the peek path
 * on the server and the claim path in the browser share ONE definition.
 */
export function normalizeViewSeconds(raw: unknown): number {
  const n = typeof raw === 'string' ? Number(raw) : raw;
  if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0) return 0;
  return Math.floor(n);
}

/** Human phrasing for a view window, e.g. 30 -> "30 seconds", 90 -> "1 min 30 sec". */
export function formatViewDuration(seconds: number): string {
  if (seconds <= 0) return '';
  if (seconds < 60) return `${seconds} second${seconds === 1 ? '' : 's'}`;
  const mins = Math.floor(seconds / 60);
  const rest = seconds % 60;
  const m = `${mins} minute${mins === 1 ? '' : 's'}`;
  return rest === 0 ? m : `${m} ${rest} second${rest === 1 ? '' : 's'}`;
}

/** Countdown display for the viewer pill: "0:45", "1:05". */
export function formatClock(seconds: number): string {
  const s = Math.max(0, seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
