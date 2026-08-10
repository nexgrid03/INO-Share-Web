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

  let res: Response;
  try {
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
    });
  } catch (err) {
    console.error('[view-once-claim] upstream error', { token, err });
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
