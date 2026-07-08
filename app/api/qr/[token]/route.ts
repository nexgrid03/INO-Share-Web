import QRCode from 'qrcode';
import { shareUrl } from '@/lib/config';

export const runtime = 'nodejs';

/**
 * GET /api/qr/[token]?format=svg|png
 *
 * Generates a QR code that ALWAYS encodes the canonical public share URL:
 *     {NEXT_PUBLIC_SHARE_BASE_URL}/s/{token}
 *
 * Use this if you want the frontend to render/serve QR codes. If your backend
 * already generates QR codes, just point them at `shareUrl(token)` — the
 * canonical target defined in lib/config.ts.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;

  if (!/^[\w-]{1,128}$/.test(token)) {
    return new Response('Invalid share token.', { status: 400 });
  }

  const target = shareUrl(token);
  const format = new URL(req.url).searchParams.get('format') === 'png' ? 'png' : 'svg';

  const options = {
    errorCorrectionLevel: 'M' as const,
    margin: 2,
    width: 512,
    color: { dark: '#054f31', light: '#ffffff' }, // INO green on white
  };

  try {
    if (format === 'png') {
      const buffer = await QRCode.toBuffer(target, { ...options, type: 'png' });
      return new Response(buffer, {
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=86400, immutable',
        },
      });
    }

    const svg = await QRCode.toString(target, { ...options, type: 'svg' });
    return new Response(svg, {
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=86400, immutable',
      },
    });
  } catch (err) {
    console.error('[qr] generation failed', {
      token,
      error: err instanceof Error ? err.message : String(err),
    });
    return new Response('Failed to generate QR code.', { status: 500 });
  }
}
