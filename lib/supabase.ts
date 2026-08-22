import 'server-only';

import { getServerConfig } from './config';
import { normalizeViewSeconds } from './format';
import type { ShareDocument, ShareMetadata, ShareStatus } from './types';

/**
 * =============================================================================
 *  SUPABASE ADAPTER  —  the ONLY place that knows your backend's shape.
 * =============================================================================
 *
 *  Single Edge Function named `share`. The public token (e.g. c9f1f8614fba) or
 *  the internal share_id both resolve to the same row server-side. The token is
 *  a PATH SEGMENT (not a query param), and JSON is negotiated with ?format=json.
 *
 *  This is the single integration seam. Contract (matches functions/share):
 *
 *  1. METADATA (JSON):
 *       GET {SUPABASE_URL}/functions/v1/share/{token}?format=json
 *       Headers: apikey + Authorization: Bearer <anon key>  (gateway routing)
 *       → 200 {status:"active", count, expiresAt, documents:[{id:<index>,name,mime,...}]}
 *         410 {status:"expired"|"revoked", message}
 *         404 {status:"not_found", message}
 *         500 {status:"error", message}
 *
 *  2. FILE PROXY (streams bytes, no signed URL exposed):
 *       GET {SUPABASE_URL}/functions/v1/share/{token}/file/{index}?mode=view|download
 *       (files are addressed by their POSITION INDEX in the share, not a UUID)
 * =============================================================================
 */

interface FetchResult {
  metadata: ShareMetadata;
}

/** Fetch + normalize share metadata by TOKEN. Runs server-side only. */
export async function fetchShareMetadata(token: string): Promise<FetchResult> {
  const cfg = getServerConfig();
  // The `share` Edge Function reads the identifier from the URL PATH
  // (/share/{token}) — NOT a query param — and returns JSON when asked via
  // ?format=json (or Accept: application/json).
  const url = new URL(
    `${cfg.functionsBase}/${cfg.shareFunction}/${encodeURIComponent(token)}`,
  );
  url.searchParams.set('format', 'json');

  let res: Response;
  try {
    res = await fetch(url.toString(), {
      method: 'GET',
      // Auth is OPTIONAL (the function is --no-verify-jwt). Send apikey only if
      // an anon key is configured — the call succeeds either way.
      headers: { Accept: 'application/json', ...authHeaders(cfg.supabaseAnonKey) },
      // Never cache — share state is time-sensitive (may expire / be revoked).
      cache: 'no-store',
    });
  } catch (err) {
    throw new BackendError('Unable to reach the sharing service.', 502, err);
  }

  // The Edge Function ALWAYS returns a JSON body carrying a `status` field, on
  // every terminal state: 200 active, 410 expired/revoked, 404 not_found,
  // 500 error. So read the body and let `status` drive the outcome — do NOT
  // bail on !res.ok (that would turn a valid 410 "expired" into an error).
  let raw: unknown = null;
  try {
    raw = await res.json();
  } catch {
    raw = null;
  }

  if (raw && typeof raw === 'object') {
    const status = String((raw as Record<string, unknown>).status ?? '').toLowerCase();
    if (status === 'error') {
      throw new BackendError('Sharing service reported an error.', 502);
    }
    return { metadata: normalizeShare(token, raw) };
  }

  // No parseable JSON body — infer from the HTTP status.
  if (res.status === 404) return { metadata: emptyShare(token, 'not_found') };
  throw new BackendError(`Sharing service returned ${res.status}.`, 502);
}

export interface ViewOncePeekResult {
  status: 'ready' | 'viewed' | 'expired' | 'revoked' | 'not_found' | 'error';
  name?: string;
  type?: string;
  expiresAt?: string | null;
  message?: string;
  /**
   * Sender-chosen on-screen time limit, in seconds. 0 means no limit.
   *
   * Advisory only — it exists so the gate can tell the recipient what they are
   * about to spend BEFORE they burn the link. The authoritative value is the
   * one returned by the claim; see ViewOnceView.
   */
  viewSeconds: number;
}

/** Non-consuming status check for View-Once share by token. Server-side only. */
export async function peekViewOnce(token: string): Promise<ViewOncePeekResult> {
  const cfg = getServerConfig();
  const url = new URL(
    `${cfg.functionsBase}/${cfg.shareFunction}/v/${encodeURIComponent(token)}`,
  );
  url.searchParams.set('format', 'json');

  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json', ...authHeaders(cfg.supabaseAnonKey) },
      cache: 'no-store',
    });

    const json = await res.json();
    // NOTE: this literal is a field whitelist — anything not named here is
    // dropped. `viewSeconds` must stay listed or the gate silently loses the
    // sender's time limit.
    return {
      status: json.status || (res.ok ? 'ready' : 'not_found'),
      name: json.name ?? 'Document',
      type: json.type ?? 'Document',
      expiresAt: json.expiresAt ?? null,
      message: json.message,
      viewSeconds: normalizeViewSeconds(json.viewSeconds),
    };
  } catch (err) {
    console.error('[view-once-peek] fetch failed', { token, err });
    return {
      status: 'error',
      message: 'Unable to connect to sharing service.',
      viewSeconds: 0,
    };
  }
}

/**
 * Build the upstream request used to stream a document through our proxy.
 * The signed URL / bucket path lives entirely inside the Supabase function;
 * only `token` + the document POSITION INDEX cross the wire from us.
 *
 * The Edge Function serves files at /share/{token}/file/{index}?mode=view|download
 * — the file handle is the document's POSITION in the share (0,1,2…), which is
 * exactly what the metadata JSON returns as each document's `id`.
 */
export function buildFileProxyRequest(
  token: string,
  handle: string,
  download: boolean,
): { url: string; headers: Record<string, string> } {
  const cfg = getServerConfig();
  const url = new URL(
    `${cfg.functionsBase}/${cfg.shareFunction}/${encodeURIComponent(token)}` +
      `/file/${encodeURIComponent(handle)}`,
  );
  url.searchParams.set('mode', download ? 'download' : 'view');
  return {
    url: url.toString(),
    headers: authHeaders(cfg.supabaseAnonKey),
  };
}

/** apikey + Bearer headers, only when an anon key is configured (the `share`
 *  function is public/--no-verify-jwt, so these are optional). */
function authHeaders(anonKey: string): Record<string, string> {
  if (!anonKey) return {};
  return { apikey: anonKey, Authorization: `Bearer ${anonKey}` };
}

// ---------------------------------------------------------------------------
//  Normalization — maps ANY backend field naming into our safe UI model and
//  strips everything that isn't explicitly whitelisted (defense in depth: even
//  if the backend leaks a bucket path, it never reaches the browser).
// ---------------------------------------------------------------------------

function normalizeShare(token: string, raw: unknown): ShareMetadata {
  const root = asRecord(raw);
  // Some backends wrap the payload, e.g. { data: {...} } or { share: {...} }.
  const body = asRecord(root.data ?? root.share ?? root);

  const expiresAt = pickString(body, ['expiresAt', 'expires_at', 'expiry', 'expiresOn']);
  const createdAt = pickString(body, ['createdAt', 'created_at']);
  const title = pickString(body, ['title', 'name', 'shareTitle']);

  const rawDocs =
    firstArray(body, ['documents', 'files', 'items', 'sharedDocuments']) ?? [];
  const documents = rawDocs.map(normalizeDocument).filter(isRealDocument);

  const status = resolveStatus(body, expiresAt);

  return {
    status,
    token,
    createdAt,
    expiresAt,
    title,
    documentCount: pickNumber(body, ['documentCount', 'document_count', 'count']) ??
      documents.length,
    documents: status === 'active' ? documents : documents.map(stripAddressable),
  };
}

function normalizeDocument(raw: unknown): ShareDocument {
  const d = asRecord(raw);
  return {
    id:
      pickString(d, ['id', 'documentId', 'document_id', 'fileId', 'file_id', 'uuid']) ??
      '',
    name:
      pickString(d, ['name', 'filename', 'file_name', 'fileName', 'title', 'originalName']) ??
      'Document',
    mimeType: pickString(d, ['mimeType', 'mime_type', 'contentType', 'content_type', 'mime', 'type']),
    sizeBytes: pickNumber(d, ['sizeBytes', 'size_bytes', 'size', 'file_size', 'bytes']),
  };
}

/** Resolve status from an explicit field, or infer it from flags + expiry. */
function resolveStatus(body: Record<string, unknown>, expiresAt?: string): ShareStatus {
  const explicit = pickString(body, ['status', 'state'])?.toLowerCase();
  if (explicit) {
    if (explicit.includes('revok')) return 'revoked';
    if (explicit.includes('expir')) return 'expired';
    if (explicit.includes('not') && explicit.includes('found')) return 'not_found';
    if (explicit === 'active' || explicit === 'valid' || explicit === 'ok') return 'active';
  }

  const revoked =
    body.revoked === true ||
    body.isRevoked === true ||
    body.is_revoked === true ||
    pickString(body, ['revokedAt', 'revoked_at']) != null;
  if (revoked) return 'revoked';

  if (expiresAt) {
    const ms = Date.parse(expiresAt);
    if (!Number.isNaN(ms) && ms <= nowMs()) return 'expired';
  }

  return 'active';
}

// --- helpers ---------------------------------------------------------------

function emptyShare(token: string, status: ShareStatus): ShareMetadata {
  return { status, token, documentCount: 0, documents: [] };
}

/** For non-active shares, keep only display fields; drop the addressable id. */
function stripAddressable(doc: ShareDocument): ShareDocument {
  return { ...doc, id: '' };
}

function isRealDocument(doc: ShareDocument): boolean {
  return doc.id.length > 0 || doc.name.length > 0;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function pickString(obj: Record<string, unknown>, keys: string[]): string | undefined {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === 'string' && v.length > 0) return v;
    if (typeof v === 'number') return String(v);
  }
  return undefined;
}

function pickNumber(obj: Record<string, unknown>, keys: string[]): number | undefined {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) {
      return Number(v);
    }
  }
  return undefined;
}

function firstArray(obj: Record<string, unknown>, keys: string[]): unknown[] | undefined {
  for (const k of keys) {
    const v = obj[k];
    if (Array.isArray(v)) return v;
  }
  return undefined;
}

// `Date.now()` is intentionally wrapped so the sandbox/test layer can stub it.
function nowMs(): number {
  return Date.now();
}

/** Error type that carries an HTTP status for the route handler to surface. */
export class BackendError extends Error {
  status: number;
  cause?: unknown;
  constructor(message: string, status = 502, cause?: unknown) {
    super(message);
    this.name = 'BackendError';
    this.status = status;
    this.cause = cause;
  }
}
