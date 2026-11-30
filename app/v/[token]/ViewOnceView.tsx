'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { InoLogo } from '@/components/InoLogo';
import { CountdownTimer } from '@/components/CountdownTimer';
import { StatusScreen } from '@/components/StatusScreen';
import { ClockIcon, EyeIcon, LockIcon, ShieldIcon } from '@/components/icons';
import {
  formatClock,
  formatViewDuration,
  normalizeViewSeconds,
} from '@/lib/format';
import { OneTimeDoc, type DocKind } from './OneTimeDoc';

interface Claim {
  accessKey: string;
  name: string;
  type: string;
  kind: DocKind;
  mime: string;
  /** Authoritative on-screen limit in seconds. 0 = no limit. */
  viewSeconds: number;
}

type Phase = 'gate' | 'opening' | 'open' | 'spent';

/** Show the pill in its urgent colour for the last few seconds. */
const URGENT_AT_SECONDS = 5;

export default function ViewOnceView({
  token,
  name,
  type,
  expiresAt,
  peekViewSeconds = 0,
}: {
  token: string;
  name: string;
  type: string;
  expiresAt: string | null;
  peekViewSeconds?: number;
}) {
  const [phase, setPhase] = useState<Phase>('gate');
  const [claim, setClaim] = useState<Claim | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** True once the document has actually painted — the timer starts here. */
  const [ready, setReady] = useState(false);
  /** Blur the document: the tab is hidden or the window lost focus. */
  const [shielded, setShielded] = useState(false);
  /** Seconds left on screen; null when there is no limit. */
  const [remaining, setRemaining] = useState<number | null>(null);
  /** Set when the countdown (not the backend) ended the session. */
  const [timedOut, setTimedOut] = useState(false);

  /**
   * Wall-clock deadline, in ms since epoch. A REF, not state, for two reasons:
   * a parent re-render must not restart the window, and the value must survive
   * the tick effect re-running. Latched exactly once per claim.
   */
  const deadlineRef = useRef<number | null>(null);
  /** Any object URL we created, so teardown can revoke it. */
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const block = (e: Event) => e.preventDefault();
    document.addEventListener('contextmenu', block);
    return () => document.removeEventListener('contextmenu', block);
  }, []);

  // Warn on navigation only while a document is actually on screen. Once it is
  // destroyed there is nothing to warn about, and the prompt just makes the tab
  // annoying to close — so this effect tears itself down when phase leaves
  // 'open'.
  useEffect(() => {
    if (phase !== 'open') return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [phase]);

  /**
   * Destroy the document. Not a cover-up: the claim state is cleared and the
   * phase change UNMOUNTS the viewer subtree, so nothing is left in the DOM to
   * recover from devtools.
   */
  const destroyNow = useCallback((viaTimer: boolean) => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (viaTimer) setTimedOut(true);
    setClaim(null);
    setRemaining(null);
    setPhase('spent');
  }, []);

  // --- Deterrent: blur whenever the tab is hidden or the window unfocused ---
  useEffect(() => {
    if (phase !== 'open') return;

    const sync = () => {
      setShielded(document.visibilityState === 'hidden' || !document.hasFocus());
    };
    sync();

    document.addEventListener('visibilitychange', sync);
    window.addEventListener('blur', sync);
    window.addEventListener('focus', sync);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('blur', sync);
      window.removeEventListener('focus', sync);
    };
  }, [phase]);

  // --- The countdown -------------------------------------------------------
  //
  // Derives remaining time from a wall-clock deadline on every tick rather than
  // decrementing a counter. Background tabs get their timers throttled to as
  // little as once per minute, so a decrementing counter would silently grant
  // far more time than the sender allowed.
  useEffect(() => {
    if (phase !== 'open' || !ready) return;

    const limit = claim?.viewSeconds ?? 0;
    if (limit <= 0) return; // no limit -> no pill, no interval at all

    if (deadlineRef.current === null) {
      deadlineRef.current = Date.now() + limit * 1000;
    }
    const deadline = deadlineRef.current;

    const tick = () => {
      const msLeft = deadline - Date.now();
      setRemaining(Math.max(0, Math.ceil(msLeft / 1000)));
      if (msLeft <= 0) destroyNow(true);
    };

    tick();
    const id = window.setInterval(tick, 250);

    // Coming back from a throttled background tab, the next interval firing can
    // be up to a minute away — check immediately instead of showing a stale
    // countdown over a document whose time is already gone.
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [phase, ready, claim, destroyNow]);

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
        // If transient server error, keep gate state so user can retry
        if (res.status >= 500 || json.status === 'error') {
          setPhase('gate');
          setError(json.message ?? 'Couldn’t connect to document service. Please try again.');
          return;
        }

        // Terminal states (viewed, expired, revoked): transition to spent
        setPhase('spent');
        setError(json.message ?? 'This document has already been viewed or has expired.');
        return;
      }
      // NOTE: field whitelist — anything not named here is dropped, so
      // `viewSeconds` must stay listed. This is the AUTHORITATIVE limit; the
      // peek value was only advisory.
      setClaim({
        accessKey: json.accessKey,
        name: json.name ?? name,
        type: json.type ?? type,
        kind: json.kind ?? 'other',
        mime: json.mime ?? 'application/octet-stream',
        viewSeconds: normalizeViewSeconds(json.viewSeconds),
      });
      setPhase('open');
    } catch {
      setPhase('gate');
      setError('Couldn’t open the document. Check your connection and try again.');
    }
  }, [token, name, type]);

  if (phase === 'spent') {
    const detail = timedOut
      ? 'Your viewing time has run out. This was a one-time document, so it can’t be opened again.'
      : error || undefined;
    return <StatusScreen kind="expired" detail={detail} />;
  }

  if (phase === 'open' && claim) {
    const fileSrc = `/api/v/${encodeURIComponent(token)}/file?k=${encodeURIComponent(
      claim.accessKey,
    )}`;
    const limited = claim.viewSeconds > 0;
    const urgent = remaining !== null && remaining <= URGENT_AT_SECONDS;

    return (
      <div className="ino-viewport">
        {/* Viewer chrome — Divine Glass */}
        <header className="ino-topbar ino-glass">
          <div className="ino-topbar__inner mx-auto w-full max-w-4xl">
            <InoLogo />
            <div className="flex items-center gap-2">
              {limited && remaining !== null && (
                <span
                  role="timer"
                  aria-live="off"
                  className={`ino-pill ${urgent ? 'ino-pill--error' : ''}`}
                >
                  <ClockIcon className="h-3.5 w-3.5" />
                  <span className="tabular-nums">{formatClock(remaining)}</span>
                </span>
              )}
              <span className="ino-pill ino-pill--warning">
                <EyeIcon className="h-3.5 w-3.5" />
                View-once
              </span>
            </div>
          </div>
        </header>

        <main className="ino-page mx-auto max-w-4xl">
          <p className="t-caption mb-3 truncate px-1 text-ink-secondary">
            {claim.name}
          </p>

          <div className="ino-stage flex min-h-[60vh] flex-1 items-center justify-center">
            <OneTimeDoc
              src={fileSrc}
              name={claim.name}
              kind={claim.kind}
              shielded={shielded}
              onReady={() => setReady(true)}
            />
          </div>
        </main>
      </div>
    );
  }

  const gateLimit = normalizeViewSeconds(peekViewSeconds);

  return (
    <div className="ino-shell ino-shell--center">
      <div className="w-full max-w-md">
        <div className="flex justify-center">
          <InoLogo size={64} className="ino-bob" />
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

          {/* The whole point of this gate is an informed, deliberate open, so
              the time limit has to be stated BEFORE the link is burned — not
              discovered afterwards. Nothing extra is shown when there is no
              limit. */}
          {gateLimit > 0 && (
            <div className="ino-inset mt-3 flex items-center gap-3">
              <span className="ino-tile ino-tile--sm">
                <ClockIcon className="h-5 w-5" />
              </span>
              <p className="t-caption text-ink-secondary">
                The sender set a time limit: you&apos;ll have{' '}
                <b className="text-ink">{formatViewDuration(gateLimit)}</b> on
                screen once you open it.
              </p>
            </div>
          )}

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
