'use client';

import { useCallback, useEffect, useState } from 'react';
import { InoLogo } from '@/components/InoLogo';
import { CountdownTimer } from '@/components/CountdownTimer';
import { StatusScreen } from '@/components/StatusScreen';
import { EyeIcon, LockIcon, ShieldIcon } from '@/components/icons';

interface Claim {
  accessKey: string;
  name: string;
  type: string;
  kind: 'pdf' | 'image' | 'other';
  mime: string;
}

type Phase = 'gate' | 'opening' | 'open' | 'spent';

export default function ViewOnceView({
  token,
  name,
  type,
  expiresAt,
}: {
  token: string;
  name: string;
  type: string;
  expiresAt: string | null;
}) {
  const [phase, setPhase] = useState<Phase>('gate');
  const [claim, setClaim] = useState<Claim | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const block = (e: Event) => e.preventDefault();
    document.addEventListener('contextmenu', block);
    return () => document.removeEventListener('contextmenu', block);
  }, []);

  useEffect(() => {
    if (phase !== 'open') return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [phase]);

  const open = useCallback(async () => {
    setPhase('opening');
    setError(null);
    try {
      const res = await fetch(`/api/v/${encodeURIComponent(token)}/claim`, {
        method: 'POST',
        cache: 'no-store',
      });
      const json = await res.json();
      if (!res.ok || json.status !== 'claimed') {
        setPhase('spent');
        setError(json.message ?? 'This document has already been viewed or has expired.');
        return;
      }
      setClaim({
        accessKey: json.accessKey,
        name: json.name ?? name,
        type: json.type ?? type,
        kind: json.kind ?? 'other',
        mime: json.mime ?? 'application/octet-stream',
      });
      setPhase('open');
    } catch {
      setPhase('gate');
      setError('Couldn’t open the document. Check your connection and try again.');
    }
  }, [token, name, type]);

  if (phase === 'spent') {
    return <StatusScreen kind="expired" detail={error || undefined} />;
  }

  if (phase === 'open' && claim) {
    const fileSrc = `/api/v/${encodeURIComponent(token)}/file?k=${encodeURIComponent(
      claim.accessKey,
    )}`;
    return (
      <div className="ino-viewport">
        {/* Viewer chrome — Divine Glass */}
        <header className="ino-topbar ino-glass">
          <div className="ino-topbar__inner mx-auto w-full max-w-4xl">
            <InoLogo />
            <span className="ino-pill ino-pill--warning">
              <EyeIcon className="h-3.5 w-3.5" />
              View-once active
            </span>
          </div>
        </header>

        <main className="ino-page mx-auto max-w-4xl">
          <p className="t-caption mb-3 truncate px-1 text-ink-secondary">
            {claim.name}
          </p>

          <div className="ino-stage flex min-h-[60vh] flex-1 items-center justify-center">
            {claim.kind === 'image' ? (
              <img
                src={fileSrc}
                alt={claim.name}
                className="pointer-events-none max-h-[80vh] max-w-full select-none object-contain"
              />
            ) : (
              <iframe
                src={fileSrc}
                title={claim.name}
                className="h-[80vh] w-full border-0 bg-elevated"
              />
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="ino-shell ino-shell--center">
      <div className="w-full max-w-md">
        <div className="flex justify-center">
          <InoLogo />
        </div>

        <div className="ino-card ino-card--lg mt-8 animate-fade-in px-5 py-6 text-left sm:px-6">
          <div className="flex justify-center">
            <span className="ino-tile">
              <LockIcon className="h-6 w-6" />
            </span>
          </div>

          <h1 className="t-section mt-5 text-center text-ink">
            Someone shared a document with you
          </h1>
          <p className="t-caption mt-2 text-center text-ink-secondary">
            You can open it one time only.
          </p>

          <div className="ino-inset mt-6 flex items-center gap-3">
            <span className="ino-tile ino-tile--sm">
              <EyeIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="t-title-md truncate text-ink">{name}</p>
              <p className="t-caption text-ink-secondary">{type} · view once</p>
            </div>
          </div>

          <div className="ino-inset ino-inset--warning t-caption mt-4">
            This document can be opened <b>only once</b>. As soon as you open it,
            the link expires permanently — make sure you are ready to view it now.
          </div>

          {error && (
            <p className="t-caption mt-4 text-center font-bold text-error-ink">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={open}
            disabled={phase === 'opening'}
            className="ino-btn ino-btn-primary mt-6 w-full"
          >
            {phase === 'opening' ? (
              <>
                <span className="ino-spinner ino-spinner--sm ino-spinner--on-brand" />
                Opening…
              </>
            ) : (
              'Open once'
            )}
          </button>

          {expiresAt && (
            <div className="mt-5 flex justify-center">
              <CountdownTimer
                expiresAt={expiresAt}
                onExpire={() => setPhase('spent')}
              />
            </div>
          )}
        </div>

        <footer className="mt-8">
          {/* Glyph sits inline so it stays with the first line when the
              caption wraps at 360px. */}
          <p className="t-caption text-ink-faint">
            <ShieldIcon className="mr-1.5 inline h-3.5 w-3.5 align-[-2px]" />
            One-time secure view via INO · private &amp; non-reusable
          </p>
        </footer>
      </div>
    </div>
  );
}
