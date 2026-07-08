import 'server-only';

import { getServerConfig } from './config';
import type { ShareDocument, ShareMetadata, ShareStatus } from './types';

/**
 * =============================================================================
 *  SUPABASE ADAPTER  —  the ONLY place that knows your backend's shape.
 * =============================================================================
 *
 *  TOKEN MIGRATION: public share links use the opaque `token`
 *  (e.g. c9f1f8614fba), NOT the internal `share_id` (share_218c...). Every
 *  lookup below sends the token to the edge functions as `?token=`.
 *
 *  This is the single integration seam. If your edge function expects a
 *  different key or a path segment, change it HERE (see the two ⬇ TOKEN lines).
 *
 *  ASSUMPTIONS (adjust to match your real backend):
 *
 *  1. METADATA ENDPOINT (returns JSON):
 *       GET {SUPABASE_URL}/functions/v1/{SHARE_METADATA_FUNCTION}?token=<token>
 *       Headers: apikey + Authorization: Bearer <anon key>
 *     A 404 (or {status:"not_found"}) is treated as NOT FOUND.
 *
 *  2. FILE PROXY ENDPOINT (streams bytes, no signed URL exposed):
 *       GET {SUPABASE_URL}/functions/v1/{SHARE_FILE_FUNCTION}
 *             ?token=<token>&documentId=<id>&download=<0|1>
 * =============================================================================
 */

interface FetchResult {
  metadata: ShareMetadata;
}

/** Fetch + normalize share metadata by TOKEN. Runs server-side only. */
export async function fetchShareMetadata(token: string): Promise<FetchResult> {
  const cfg = getServerConfig();
  const url = new URL(`${cfg.functionsBase}/${cfg.metadataFunction}`);
  url.searchParams.set('token', token); // ⬅ TOKEN: metadata lookup key

  let res: Response;
  try {
    res = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        apikey: cfg.supabaseAnonKey,
        Authorization: `Bearer ${cfg.supabaseAnonKey}`,
        Accept: 'application/json',
      },
      // Never cache — share state is time-sensitive (may expire / be revoked).
      cache: 'no-store',
    });
  } catch (err) {
    throw new BackendError('Unable to reach the sharing service.', 502, err);
  }

  if (res.status === 404) {
    return { metadata: emptyShare(token, 'not_found') };
  }

  if (!res.ok) {
    throw new BackendError(
      `Sharing service returned ${res.status}.`,
      res.status >= 500 ? 502 : res.status,
    );
  }

  let raw: unknown;
  try {
    raw = await res.json();
  } catch (err) {
    throw new BackendError('Sharing service returned a malformed response.', 502, err);
  }

  return { metadata: normalizeShare(token, raw) };
}

/**
 * Build the upstream request used to stream a document through our proxy.
 * The signed URL / bucket path lives entirely inside the Supabase function;
 * only `token` + `documentId` cross the wire from us.
 */
export function buildFileProxyRequest(
  token: string,
  documentId: string,
  download: boolean,
): { url: string; headers: Record<string, string> } {
  const cfg = getServerConfig();
  const url = new URL(`${cfg.functionsBase}/${cfg.fileFunction}`);
  url.searchParams.set('token', token); // ⬅ TOKEN: file-proxy lookup key
  url.searchParams.set('documentId', documentId);
  url.searchParams.set('download', download ? '1' : '0');
  return {
    url: url.toString(),
    headers: {
      apikey: cfg.supabaseAnonKey,
      Authorization: `Bearer ${cfg.supabaseAnonKey}`,
    },
  };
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
    mimeType: pickString(d, ['mimeType', 'mime_type', 'contentType', 'content_type', 'type']),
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
