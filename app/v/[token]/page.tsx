import type { Metadata } from 'next';
import { peekViewOnce } from '@/lib/supabase';
import { StatusScreen } from '@/components/StatusScreen';
import ViewOnceView from './ViewOnceView';

export const metadata: Metadata = {
  title: 'INO View Once Share',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

const TERMINAL_MAP: Record<string, 'expired' | 'revoked' | 'not_found' | 'error'> = {
  viewed: 'expired',
  expired: 'expired',
  revoked: 'revoked',
  not_found: 'not_found',
};

/**
 * Public recipient entry point for View-Once share link: /v/[token]
 *
 * Page load only PEEKS (non-consuming). Only clicking "Open once" POSTs /claim
 * and burns the single view token.
 */
export default async function ViewOncePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const peek = await peekViewOnce(token);

  if (peek.status !== 'ready') {
    const kind = TERMINAL_MAP[peek.status] || 'error';
    const detail =
      peek.status === 'viewed'
        ? 'This document has already been viewed.'
        : peek.message;

    return <StatusScreen kind={kind} detail={detail} />;
  }

  return (
    <ViewOnceView
      token={token}
      name={peek.name || 'Document'}
      type={peek.type || 'Document'}
      expiresAt={peek.expiresAt || null}
      // Advisory: lets the gate state the cost before the recipient burns the
      // link. The claim response is what actually drives the countdown.
      peekViewSeconds={peek.viewSeconds}
    />
  );
}
