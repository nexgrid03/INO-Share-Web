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
      <div className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col px-4 pb-12 pt-6 sm:px-6">
        <header className="mb-4 flex items-center justify-between">
          <InoLogo />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 border border-amber-200">
            <EyeIcon className="h-3.5 w-3.5" />
            View-once active
          </span>
        </header>

        <div className="flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-xl flex items-center justify-center min-h-[60vh]">
          {claim.kind === 'image' ? (
            <img
              src={fileSrc}
              alt={claim.name}
              className="max-h-[80vh] max-w-full object-contain select-none pointer-events-none"
            />
          ) : (
            <iframe
              src={fileSrc}
              title={claim.name}
              className="h-[80vh] w-full border-0 bg-white"
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-8 sm:px-6">
      <div className="text-center">
        <InoLogo />
      </div>

      <div className="mt-6 animate-fade-in overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ino-green-100 text-ino-green-700">
          <LockIcon className="h-6 w-6" />
        </div>

        <h1 className="mt-4 text-center text-lg font-bold text-slate-800">
          Someone shared a document with you
        </h1>
        <p className="mt-1 text-center text-xs text-slate-500">
          You can open it one time only.
        </p>

        <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ino-blue-50 text-ino-blue-600">
              <EyeIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">{name}</p>
              <p className="text-xs text-slate-500">{type} · view once</p>
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
          ⚠️ This document can be opened <b>only once</b>. As soon as you open it, the link
          expires permanently — make sure you are ready to view it now.
        </div>

        {error && (
          <p className="mt-3 text-center text-xs font-medium text-rose-600">{error}</p>
        )}

        <button
          type="button"
          onClick={open}
          disabled={phase === 'opening'}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-ino-green-600 to-ino-blue-600 py-3 text-sm font-bold text-white shadow-md transition hover:from-ino-green-700 hover:to-ino-blue-700 disabled:opacity-50"
        >
          {phase === 'opening' ? 'Opening...' : 'Open once'}
        </button>

        {expiresAt && (
          <div className="mt-4 text-center">
            <CountdownTimer expiresAt={expiresAt} onExpire={() => setPhase('spent')} />
          </div>
        )}
      </div>

      <footer className="mt-6 text-center text-xs text-slate-400">
        <ShieldIcon className="inline h-3.5 w-3.5 mr-1" />
        One-time secure view via INO · private & non-reusable
      </footer>
    </div>
  );
}
