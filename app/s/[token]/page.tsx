import type { Metadata } from 'next';
import { ShareView } from '@/components/ShareView';
import { fetchShareMetadata } from '@/lib/supabase';
import type { ShareMetadata } from '@/lib/types';

export const metadata: Metadata = {
  title: 'INO Secure Share',
  robots: { index: false, follow: false },
};

// Share state (active/expired/revoked) is time-sensitive — never statically cache.
export const dynamic = 'force-dynamic';

/**
 * Public share entry: /s/[token]
 *
 * Pre-fetches metadata server-side during SSR for instant initial paint (no client
 * waterfall or loading spinner). If the share was just created or the Edge Function
 * was cold, server-side retries resolve it before sending the complete HTML.
 */
export default async function SharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  let initialData: ShareMetadata | null = null;
  try {
    const result = await fetchShareMetadata(token);
    initialData = result.metadata;
  } catch {
    // If SSR pre-fetch fails after server-side retries, initialData remains null,
    // and ShareView on the client will attempt to fetch and render the appropriate state.
    initialData = null;
  }

  return <ShareView token={token} initialData={initialData} />;
}
