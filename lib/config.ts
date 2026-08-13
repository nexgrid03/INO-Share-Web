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
    'https://ino-share-web.vercel.app',
} as const;

/** Build the canonical public URL for a share (matches the QR target).
 *  Post token-migration this is /s/{token}. */
export function shareUrl(token: string): string {
  return `${publicConfig.shareBaseUrl}/s/${encodeURIComponent(token)}`;
}

/** Fallback Supabase Functions host for the INO project. This is a PUBLIC value
 *  (project refs ship in every client) — NOT a secret. It is only used when no
 *  SUPABASE_FUNCTIONS_URL / SUPABASE_URL env var is configured, so production
 *  works even before env vars are set in Vercel. Override via env in any other
 *  environment. */
const DEFAULT_FUNCTIONS_URL = 'https://ilfzppryyojoponkomrw.functions.supabase.co';

/**
 * Server-only config. MUST only be called from route handlers / server code.
 *
 * The `share` Edge Function is deployed `--no-verify-jwt`, so the anon key is
 * OPTIONAL — the call works without it. We never throw here: a misconfigured
 * env should degrade to the public default, not 502 every request.
 */
export function getServerConfig() {
  // Precedence: explicit functions URL → derived from SUPABASE_URL → default.
  const explicitFunctionsUrl = process.env.SUPABASE_FUNCTIONS_URL?.replace(/\/$/, '');
  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const functionsBase =

    explicitFunctionsUrl ||
    (supabaseUrl ? `${supabaseUrl}/functions/v1` : DEFAULT_FUNCTIONS_URL);

  return {
    functionsBase,
    // Optional — only sent as apikey/Authorization when present.
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
    // Single Edge Function named `share`. Metadata at /share/{token}, files at
    // /share/{token}/file/{index} — token is a PATH segment; JSON via ?format=json.
    shareFunction: process.env.SHARE_FUNCTION || 'share',
  };
}
