import { getServerConfig } from '@/lib/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/v/[token]/file?k=accessKey
 *
 * Streams a claimed one-time document's bytes inline using accessKey.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const accessKey = new URL(req.url).searchParams.get('k') || '';

  if (!isValidToken(token) || !accessKey) {
    return new Response('Invalid request.', { status: 400 });
  }

  const cfg = getServerConfig();
  const upstreamUrl = `${cfg.functionsBase}/${cfg.shareFunction}/v/${encodeURIComponent(
    token,
  )}/file?k=${encodeURIComponent(accessKey)}`;

  let res: Response;
  try {
    res = await fetch(upstreamUrl, {
      method: 'GET',
      headers: cfg.supabaseAnonKey
        ? {
            apikey: cfg.supabaseAnonKey,
            Authorization: `Bearer ${cfg.supabaseAnonKey}`,
          }
        : {},
      cache: 'no-store',
    });
  } catch (err) {
    console.error('[view-once-file] upstream fetch failed', { token, err });
    return new Response('Unable to reach document service.', { status: 502 });
  }

  if (!res.ok || !res.body) {
    return new Response('This document has expired or is no longer available.', {
      status: res.status === 404 ? 404 : 410,
    });
  }

  const headers = new Headers();
  headers.set(
    'Content-Type',
    res.headers.get('content-type') || 'application/octet-stream',
  );
  headers.set('Content-Disposition', 'inline');
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  headers.set('X-Content-Type-Options', 'nosniff');

  return new Response(res.body, { status: 200, headers });
}

function isValidToken(token: string): boolean {
  return (
    typeof token === 'string' && token.length > 0 && token.length <= 128 && /^[\w-]+$/.test(token)
  );
}
