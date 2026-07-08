import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/diag?token=<token>
 *
 * TEMPORARY production diagnostic. Reports the deployed commit, whether env
 * vars are present (booleans only — never the values), and the result of a
 * live upstream probe to the `share` Edge Function from inside Vercel.
 * No secrets are returned. Remove once production is confirmed healthy.
 */
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get('token') || 'c9f1f8614fba';

  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '') || '';
  const functionsUrl = process.env.SUPABASE_FUNCTIONS_URL?.replace(/\/$/, '') || '';
  const anonKey = process.env.SUPABASE_ANON_KEY || '';
  const shareFunction = process.env.SHARE_FUNCTION || 'share';

  const functionsBase =
    functionsUrl ||
    (supabaseUrl
      ? `${supabaseUrl}/functions/v1`
      : 'https://ilfzppryyojoponkomrw.functions.supabase.co');

  const report: Record<string, unknown> = {
    deployedCommit: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
    env: {
      SUPABASE_URL_set: Boolean(supabaseUrl),
      SUPABASE_URL_host: safeHost(supabaseUrl),
      SUPABASE_FUNCTIONS_URL_set: Boolean(functionsUrl),
      SUPABASE_ANON_KEY_set: Boolean(anonKey),
      SUPABASE_ANON_KEY_len: anonKey.length,
      SHARE_FUNCTION: shareFunction,
      NEXT_PUBLIC_SHARE_BASE_URL: process.env.NEXT_PUBLIC_SHARE_BASE_URL ?? null,
    },
    resolvedFunctionsBaseHost: safeHost(functionsBase),
  };

  const probeUrl = `${functionsBase}/${shareFunction}/${encodeURIComponent(token)}?format=json`;
  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (anonKey) {
      headers.apikey = anonKey;
      headers.Authorization = `Bearer ${anonKey}`;
    }
    const r = await fetch(probeUrl, { headers, cache: 'no-store' });
    let bodyStatus: unknown = null;
    let parsed = false;
    try {
      const j = (await r.json()) as Record<string, unknown>;
      parsed = true;
      bodyStatus = j?.status ?? null;
    } catch {
      /* non-JSON body */
    }
    report.probe = {
      pathShape: `${shareFunction}/{token}?format=json`,
      upstreamHttp: r.status,
      bodyParsed: parsed,
      bodyStatus,
    };
  } catch (e) {
    report.probe = { error: e instanceof Error ? e.message : String(e) };
  }

  return NextResponse.json(report, {
    headers: { 'Cache-Control': 'no-store' },
  });
}

function safeHost(u: string): string | null {
  if (!u) return null;
  try {
    return new URL(u).host;
  } catch {
    return 'invalid-url';
  }
}
