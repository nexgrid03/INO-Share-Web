/**
 * Frontend-facing types. These describe the SAFE, normalized shape the UI works
 * with — deliberately free of anything sensitive (no bucket paths, no storage
 * keys, no signed URLs). The adapter in lib/supabase.ts maps the raw backend
 * response into these types and strips everything else.
 */

export type ShareStatus = 'active' | 'expired' | 'revoked' | 'not_found';

export interface ShareDocument {
  /** Opaque document identifier used only to address the file proxy endpoint. */
  id: string;
  /** Display filename, e.g. "Passport.pdf". */
  name: string;
  /** MIME type, e.g. "application/pdf". Optional. */
  mimeType?: string;
  /** File size in bytes, if known. */
  sizeBytes?: number;
}

export interface ShareMetadata {
  status: ShareStatus;
  /** Opaque public share token from the URL (e.g. "c9f1f8614fba"). */
  token: string;
  /** ISO timestamp when the share was created, if provided by the backend. */
  createdAt?: string;
  /** ISO timestamp when the share expires. Present for active/expired shares. */
  expiresAt?: string;
  /** Number of documents in the share. */
  documentCount: number;
  /** The shared documents. Empty for non-active states. */
  documents: ShareDocument[];
  /** Optional human-readable title for the share, if the backend supplies one. */
  title?: string;
}

/** Discriminated result returned by the /api/share/[token] route handler. */
export type ShareApiResponse =
  | { ok: true; data: ShareMetadata }
  | { ok: false; status: ShareStatus; message: string };
