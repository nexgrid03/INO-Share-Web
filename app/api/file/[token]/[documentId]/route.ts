import { buildFileProxyRequest } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/file/[token]/[documentId]?download=1
 *
 * Streams a shared document to the browser by proxying the EXISTING Supabase
 * file-proxy edge function server-side, looked up by TOKEN.
 *
 * SECURITY: The signed URL / bucket path is resolved and consumed entirely
 * inside the Supabase function and this handler — it is never sent to the
 * browser. The client only ever sees this same-origin URL.
 *
 *   ?download=1  → forces a "Save as" download (Content-Disposition: attachment)
 *   (default)    → inline view (Content-Disposition: inline)
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ token: string; documentId: string }> },
) {
  const { token, documentId } = await params;

  if (!isValidId(token) || !isValidId(documentId)) {
    return new Response('Invalid request.', { status: 400 });
  }

  const download = new URL(req.url).searchParams.get('download') === '1';
  const upstream = buildFileProxyRequest(token, documentId, download);

  let res: Response | null = null;
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      res = await fetch(upstream.url, {
        method: 'GET',
        headers: upstream.headers,
        cache: 'no-store',
        signal: controller.signal,
      }).finally(() => clearTimeout(timeoutId));

      if (res.status < 500) {
        break;
      }

      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 350));
      }
    } catch (err) {
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 350));
        continue;
      }
      console.error('[file] upstream fetch failed', {
        token,
        documentId,
        error: err instanceof Error ? err.message : String(err),
      });
      return new Response('Unable to reach the document service.', { status: 502 });
    }
  }

  if (!res) {
    return new Response('Unable to reach the document service.', { status: 502 });
  }

  if (!res.ok || !res.body) {
    // Map upstream auth/expiry failures to a clean status; never leak the body.
    const status = res.status === 404 ? 404 : res.status === 403 ? 403 : 502;
    return new Response(
      status === 404
        ? 'Document not found.'
        : status === 403
          ? 'This document is no longer available.'
          : 'Unable to load the document.',
      { status },
    );
  }

  // Re-emit a curated set of headers. We deliberately do NOT forward upstream
  // headers wholesale (they may contain storage/signing metadata).
  const headers = new Headers();
  headers.set(
    'Content-Type',
    res.headers.get('content-type') || 'application/octet-stream',
  );
  const len = res.headers.get('content-length');
  if (len) headers.set('Content-Length', len);

  const disposition = res.headers.get('content-disposition');
  if (disposition) {
    headers.set('Content-Disposition', disposition);
  } else {
    // Fall back to a safe disposition; filename is provided by the download attr.
    headers.set('Content-Disposition', download ? 'attachment' : 'inline');
  }

  headers.set('Cache-Control', 'private, no-store, max-age=0');
  headers.set('X-Content-Type-Options', 'nosniff');

  return new Response(res.body, { status: 200, headers });
}

function isValidId(id: string): boolean {
  return typeof id === 'string' && id.length > 0 && id.length <= 128 && /^[\w-]+$/.test(id);
}
