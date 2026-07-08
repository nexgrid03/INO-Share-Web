import { NextResponse } from 'next/server';
import { BackendError, fetchShareMetadata } from '@/lib/supabase';
import type { ShareApiResponse } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/share/[token]
 *
 * Same-origin BFF endpoint the browser calls. It proxies to the existing
 * Supabase metadata edge function server-side (looked up by TOKEN) and returns
 * ONLY the safe, normalized share metadata — no Supabase URL, key, bucket path
 * or signed URL ever reaches the client.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string }> },
): Promise<NextResponse<ShareApiResponse>> {
  const { token } = await params;

  if (!isValidToken(token)) {
    return NextResponse.json(
      { ok: false, status: 'not_found', message: 'Invalid share link.' },
      { status: 404 },
    );
  }

  try {
    const { metadata } = await fetchShareMetadata(token);

    if (metadata.status === 'not_found') {
      return NextResponse.json(
        { ok: false, status: 'not_found', message: 'Share not found.' },
        { status: 404 },
      );
    }

    // active / expired / revoked all return ok:true — the UI decides how to render.
    return NextResponse.json({ ok: true, data: metadata }, { status: 200 });
  } catch (err) {
    const status = err instanceof BackendError ? err.status : 502;
    // Log server-side only; never forward internal error details to the client.
    console.error('[share] failed to load metadata', {
      token,
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      {
        ok: false,
        status: 'not_found',
        message: 'We couldn’t load this share right now. Please try again.',
      },
      { status },
    );
  }
}

/** Guardrail against malformed / injected tokens. */
function isValidToken(token: string): boolean {
  return (
    typeof token === 'string' && token.length > 0 && token.length <= 128 && /^[\w-]+$/.test(token)
  );
}
