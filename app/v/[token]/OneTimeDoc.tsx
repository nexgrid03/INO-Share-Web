'use client';

import { useState } from 'react';

export type DocKind = 'pdf' | 'image' | 'other';

/**
 * Renders a claimed one-time document.
 *
 * Owns its own load state and reports readiness UP via `onReady` — the parent
 * never reaches into these internals. That matters because the on-screen
 * countdown starts on `onReady`, so a slow file fetch does not eat into the
 * recipient's viewing window.
 *
 * `onReady` is fired at most once per mount: the parent latches the deadline on
 * the first call, but keeping the guard here means a browser that fires a
 * duplicate `load` (some do on PDF re-layout) cannot produce a second signal.
 */
export function OneTimeDoc({
  src,
  name,
  kind,
  shielded,
  onReady,
}: {
  src: string;
  name: string;
  kind: DocKind;
  /** Blur the document — the tab is backgrounded or unfocused. */
  shielded: boolean;
  onReady: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const [fired, setFired] = useState(false);

  const ready = () => {
    if (fired) return;
    setFired(true);
    onReady();
  };

  const shieldClass = shielded ? 'vo-shield' : '';

  if (failed) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <p className="t-body text-center text-ink-secondary">
          This document could not be displayed.
        </p>
      </div>
    );
  }

  if (kind === 'image') {
    // Deliberately a plain <img>: these are one-time bytes from our own
    // no-store proxy, and next/image would try to fetch and cache them through
    // the optimiser — which cannot work for a single-use URL.
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        onLoad={ready}
        onError={() => setFailed(true)}
        onDragStart={(e) => e.preventDefault()}
        draggable={false}
        className={`vo-noselect max-h-[80vh] max-w-full object-contain ${shieldClass}`}
      />
    );
  }

  // PDF and every other type go through the browser's native viewer in an
  // iframe. `#toolbar=0&navpanes=0` suppresses the download/print chrome in
  // Chrome and Edge; Firefox and Safari ignore it (see the caveat in the
  // parent component).
  const frameSrc = kind === 'pdf' ? `${src}#toolbar=0&navpanes=0&view=FitH` : src;

  return (
    <iframe
      src={frameSrc}
      title={name}
      onLoad={ready}
      className={`vo-noselect h-[80vh] w-full border-0 bg-elevated ${shieldClass}`}
    />
  );
}
