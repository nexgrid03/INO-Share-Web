/**
 * Centralized environment configuration.
 *
 * Server-only values are read lazily inside route handlers so that a missing
 * variable throws a clear error at request time (and never leaks into the
 * client bundle). Only `publicConfig` is safe to import from client components.
 */

/** Values safe to expose to the browser. */
export const publicConfig = {
  /** Canonical hosting origin, used to build QR targets and canonical links. */
  shareBaseUrl:
    process.env.NEXT_PUBLIC_SHARE_BASE_URL?.replace(/\/$/, '') ||
    'https://share.inoapp.in',
} as const;

/** Build the canonical public URL for a share (matches the QR target).
 *  Post token-migration this is /s/{token}. */
export function shareUrl(token: string): string {
  return `${publicConfig.shareBaseUrl}/s/${encodeURIComponent(token)}`;
}

/**
 * Server-only config. MUST only be called from route handlers / server code.
 * Throws if a required variable is missing so misconfiguration fails loudly.
 */
export function getServerConfig() {
  const supabaseUrl = requireEnv('SUPABASE_URL').replace(/\/$/, '');
  return {
    supabaseUrl,
    supabaseAnonKey: requireEnv('SUPABASE_ANON_KEY'),
    // Single Edge Function named `share`. Metadata lives at /share/{token} and
    // files at /share/{token}/file/{index} — the token is a PATH segment, and
    // JSON is negotiated with ?format=json.
    shareFunction: process.env.SHARE_FUNCTION || 'share',
    functionsBase: `${supabaseUrl}/functions/v1`,
  };
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable "${name}". ` +
        `Set it in .env.local (local) and in Vercel → Settings → Environment Variables.`,
    );
  }
  return value;
}
