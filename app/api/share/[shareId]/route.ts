import { NextResponse } from 'next/server';
import { BackendError, fetchShareMetadata } from '@/lib/supabase';
import type { ShareApiResponse } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/share/[shareId]
 *
 * Same-origin BFF endpoint the browser calls. It proxies to the existing
 * Supabase metadata edge function server-side and returns ONLY the safe,
 * normalized share metadata — no Supabase URL, key, bucket path or signed URL
 * ever reaches the client.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ shareId: string }> },
): Promise<NextResponse<ShareApiResponse>> {
  const { shareId } = await params;

  if (!isValidShareId(shareId)) {
    return NextResponse.json(
      { ok: false, status: 'not_found', message: 'Invalid share link.' },
      { status: 404 },
    );
  }

  try {
    const { metadata } = await fetchShareMetadata(shareId);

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
      shareId,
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

/** Guardrail against malformed / injected identifiers. */
function isValidShareId(id: string): boolean {
  return typeof id === 'string' && id.length > 0 && id.length <= 128 && /^[\w-]+$/.test(id);
}
