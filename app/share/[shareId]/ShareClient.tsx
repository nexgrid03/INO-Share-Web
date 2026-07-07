'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ShareApiResponse, ShareMetadata, ShareStatus } from '@/lib/types';
import { Loading } from '@/components/Loading';
import { StatusScreen } from '@/components/StatusScreen';
import { ActiveShare } from './ActiveShare';

type StatusKind = 'expired' | 'revoked' | 'not_found' | 'error';

type State =
  | { phase: 'loading' }
  | { phase: 'active'; data: ShareMetadata }
  | { phase: 'status'; kind: StatusKind; detail?: string };

/**
 * Client-side controller for a share. Fetches metadata from our same-origin
 * BFF route (`/api/share/[shareId]`), shows a loading state, then routes to the
 * correct UI: active share, or a branded status screen.
 */
export function ShareClient({ shareId }: { shareId: string }) {
  const [state, setState] = useState<State>({ phase: 'loading' });

  const load = useCallback(async () => {
    setState({ phase: 'loading' });
    try {
      const res = await fetch(`/api/share/${encodeURIComponent(shareId)}`, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });

      // A server-side (5xx) failure is transient — show the retryable error UI,
      // never a misleading "not found".
      if (res.status >= 500) {
        setState({ phase: 'status', kind: 'error' });
        return;
      }

      const json = (await res.json()) as ShareApiResponse;

      if (json.ok) {
        if (json.data.status === 'active') {
          setState({ phase: 'active', data: json.data });
        } else {
          setState({ phase: 'status', kind: toStatusKind(json.data.status) });
        }
      } else {
        setState({
          phase: 'status',
          kind: toStatusKind(json.status),
          detail: json.status === 'not_found' ? undefined : json.message,
        });
      }
    } catch {
      setState({ phase: 'status', kind: 'error' });
    }
  }, [shareId]);

  useEffect(() => {
    load();
  }, [load]);

  if (state.phase === 'loading') return <Loading />;

  if (state.phase === 'active') {
    return (
      <ActiveShare
        data={state.data}
        onExpire={() => setState({ phase: 'status', kind: 'expired' })}
      />
    );
  }

  return (
    <StatusScreen
      kind={state.kind}
      detail={state.detail}
      onRetry={state.kind === 'error' ? load : undefined}
    />
  );
}

function toStatusKind(status: ShareStatus): StatusKind {
  switch (status) {
    case 'expired':
      return 'expired';
    case 'revoked':
      return 'revoked';
    case 'not_found':
      return 'not_found';
    default:
      return 'error';
  }
}
