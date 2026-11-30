import { getServerConfig } from '@/lib/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/v/[token]/claim
 *
 * Burns a one-time link and returns the short-lived access key.
 * POST-only: a GET must never consume a share.
 */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;

  if (!isValidToken(token)) {
    return new Response(
      JSON.stringify({ status: 'not_found', message: 'Invalid token.' }),
      { status: 404, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const cfg = getServerConfig();
  const upstreamUrl = `${cfg.functionsBase}/${cfg.shareFunction}/v/${encodeURIComponent(
    token,
  )}/claim`;

  let res: Response | null = null;
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      res = await fetch(upstreamUrl, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          ...(cfg.supabaseAnonKey
            ? {
                apikey: cfg.supabaseAnonKey,
                Authorization: `Bearer ${cfg.supabaseAnonKey}`,
              }
            : {}),
        },
        cache: 'no-store',
        signal: controller.signal,
      }).finally(() => clearTimeout(timeoutId));

      // If success or normal client error (e.g. 400, 404, 410), don't retry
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
      console.error('[view-once-claim] upstream error', { token, err });
      return new Response(
        JSON.stringify({ status: 'error', message: 'Sharing service unreachable.' }),
        { status: 502, headers: { 'Content-Type': 'application/json' } },
      );
    }
  }

  if (!res) {
    return new Response(
      JSON.stringify({ status: 'error', message: 'Sharing service unreachable.' }),
      { status: 502, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const body = await res.text();
  return new Response(body, {
    status: res.status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function isValidToken(token: string): boolean {
  return (
    typeof token === 'string' && token.length > 0 && token.length <= 128 && /^[\w-]+$/.test(token)
  );
}
