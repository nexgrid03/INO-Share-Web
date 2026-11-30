'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ShareApiResponse, ShareMetadata, ShareStatus } from '@/lib/types';
import { Loading } from '@/components/Loading';
import { StatusScreen } from '@/components/StatusScreen';
import { ActiveShare } from '@/components/ActiveShare';

type StatusKind = 'expired' | 'revoked' | 'not_found' | 'error';

type State =
  | { phase: 'loading' }
  | { phase: 'active'; data: ShareMetadata }
  | { phase: 'status'; kind: StatusKind; detail?: string };

/**
 * Client-side controller for a share. Fetches metadata from our same-origin
 * BFF route (`/api/share/[token]`), shows a loading state, then routes to the
 * correct UI: active share, or a branded status screen.
 */
export function ShareView({
  token,
  initialData,
}: {
  token: string;
  initialData?: ShareMetadata | null;
}) {
  const [state, setState] = useState<State>(() => {
    if (initialData) {
      if (initialData.status === 'active') {
        return { phase: 'active', data: initialData };
      }
      return { phase: 'status', kind: toStatusKind(initialData.status) };
    }
    return { phase: 'loading' };
  });

  const load = useCallback(
    async (attempt = 1) => {
      setState({ phase: 'loading' });
      try {
        const res = await fetch(`/api/share/${encodeURIComponent(token)}`, {
          cache: 'no-store',
          headers: { Accept: 'application/json' },
        });

        // Transient 5xx failure: retry up to 3 times before displaying error
        if (res.status >= 500) {
          if (attempt < 3) {
            await new Promise((r) => setTimeout(r, 400 * attempt));
            return load(attempt + 1);
          }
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
          // If the share was just created, retry after a short delay before displaying not_found
          if (json.status === 'not_found' && attempt < 3) {
            await new Promise((r) => setTimeout(r, 400 * attempt));
            return load(attempt + 1);
          }

          setState({
            phase: 'status',
            kind: toStatusKind(json.status),
            detail: json.status === 'not_found' ? undefined : json.message,
          });
        }
      } catch {
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 400 * attempt));
          return load(attempt + 1);
        }
        setState({ phase: 'status', kind: 'error' });
      }
    },
    [token],
  );

  useEffect(() => {
    // Only fetch if initial data was not provided or failed server pre-fetch
    if (!initialData) {
      load();
    }
  }, [load, initialData]);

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
