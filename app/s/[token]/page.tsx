import type { Metadata } from 'next';
import { ShareView } from '@/components/ShareView';

export const metadata: Metadata = {
  title: 'INO Secure Share',
  robots: { index: false, follow: false },
};

// Share state (active/expired/revoked) is time-sensitive — never statically cache.
export const dynamic = 'force-dynamic';

/**
 * Public share entry: /s/[token]
 *
 * `token` is the opaque public share token (e.g. c9f1f8614fba) that the backend
 * mints during the token migration and encodes in QR codes. It is handed to the
 * client component, which fetches metadata from our same-origin API (keyed by
 * token) and renders loading / active / expired / revoked / not-found.
 */
export default async function SharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ShareView token={token} />;
}
