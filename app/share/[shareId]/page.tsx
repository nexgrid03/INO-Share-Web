import type { Metadata } from 'next';
import { ShareClient } from './ShareClient';

export const metadata: Metadata = {
  title: 'INO Secure Share',
  robots: { index: false, follow: false },
};

// Share state (active/expired/revoked) is time-sensitive — never statically cache.
export const dynamic = 'force-dynamic';

/**
 * Server entry for /share/[shareId]. Intentionally thin: it hands the shareId
 * to the client component, which fetches metadata from our same-origin API and
 * renders the loading / active / expired / revoked / not-found states.
 */
export default async function SharePage({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  const { shareId } = await params;
  return <ShareClient shareId={shareId} />;
}
