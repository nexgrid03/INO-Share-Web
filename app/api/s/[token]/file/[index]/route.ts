import { getServerConfig } from '@/lib/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/s/[token]/file/[index]
 *
 * Streams a shared file's bytes from the Supabase `share` Edge Function.
 * The browser only ever sees this same-origin URL, so the Supabase functions host,
 * bucket path, signed URLs, and storage tokens are never exposed to the client.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ token: string; index: string }> },
) {
  const { token, index } = await params;

  if (!isValidId(token) || !isValidId(index)) {
    return new Response('Invalid request.', { status: 400 });
  }

  const urlObj = new URL(req.url);
  const mode =
    urlObj.searchParams.get('mode') === 'download' ||
    urlObj.searchParams.get('download') === '1'
      ? 'download'
      : 'view';

  const cfg = getServerConfig();
  const upstreamUrl = `${cfg.functionsBase}/${cfg.shareFunction}/${encodeURIComponent(
    token,
  )}/file/${encodeURIComponent(index)}?mode=${mode}`;

  let res: Response | null = null;
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      res = await fetch(upstreamUrl, {
        method: 'GET',
        headers: cfg.supabaseAnonKey
          ? {
              apikey: cfg.supabaseAnonKey,
              Authorization: `Bearer ${cfg.supabaseAnonKey}`,
            }
          : {},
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
      console.error('[file-proxy] upstream fetch failed', {
        token,
        index,
        error: err instanceof Error ? err.message : String(err),
      });
      return new Response('Unable to reach the document service.', { status: 502 });
    }
  }

  if (!res) {
    return new Response('Unable to reach the document service.', { status: 502 });
  }

  if (!res.ok || !res.body) {
    const status = res.status === 404 ? 404 : res.status === 410 ? 410 : 502;
    return new Response(
      status === 404
        ? 'Document not found.'
        : status === 410
          ? 'This document has expired or is no longer available.'
          : 'Unable to load the document.',
      { status },
    );
  }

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
    headers.set(
      'Content-Disposition',
      mode === 'download' ? 'attachment' : 'inline',
    );
  }

  headers.set('Cache-Control', 'private, no-store, max-age=0');
  headers.set('X-Content-Type-Options', 'nosniff');

  return new Response(res.body, { status: 200, headers });
}

function isValidId(id: string): boolean {
  return (
    typeof id === 'string' && id.length > 0 && id.length <= 128 && /^[\w-]+$/.test(id)
  );
}
