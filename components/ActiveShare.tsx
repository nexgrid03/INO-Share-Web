'use client';

import type { ShareMetadata } from '@/lib/types';
import { InoLogo } from '@/components/InoLogo';
import { CountdownTimer } from '@/components/CountdownTimer';
import { DocumentList } from '@/components/DocumentList';
import { DocumentIcon, ShieldIcon } from '@/components/icons';
import { formatDateTime } from '@/lib/format';

/** The main active-share experience: branding, summary, countdown, documents. */
export function ActiveShare({
  data,
  onExpire,
}: {
  data: ShareMetadata;
  onExpire: () => void;
}) {
  const count = data.documentCount || data.documents.length;

  return (
    <div className="ino-viewport">
      {/* Divine Glass top bar */}
      <header className="ino-topbar ino-glass">
        <div className="ino-topbar__inner mx-auto w-full max-w-2xl">
          <InoLogo />
          <span className="ino-pill">
            <ShieldIcon className="h-3.5 w-3.5" />
            Secure share
          </span>
        </div>
      </header>

      <main className="ino-page mx-auto max-w-2xl">
        {/* Summary card — hero sweep over an inset meta row */}
        <section className="ino-card ino-card--lg ino-card--flush animate-fade-in">
          <div className="ino-hero px-5 py-6 sm:px-6">
            <h1 className="t-page">
              {data.title || 'Documents shared with you'}
            </h1>
            <p className="t-body mt-2 opacity-90">
              Review, view and download the files below.
            </p>
          </div>

          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span className="flex items-center gap-3">
              <span className="ino-tile ino-tile--sm">
                <DocumentIcon className="h-5 w-5" />
              </span>
              <span className="t-title-md text-ink">
                {count} {count === 1 ? 'document' : 'documents'}
              </span>
            </span>

            <div className="flex flex-col gap-1.5 sm:items-end">
              {data.expiresAt ? (
                <>
                  <div className="flex items-center gap-2">
                    <span className="t-caption text-ink-secondary">
                      Expires in
                    </span>
                    <CountdownTimer
                      expiresAt={data.expiresAt}
                      onExpire={onExpire}
                    />
                  </div>
                  <span className="t-caption text-ink-faint">
                    {formatDateTime(data.expiresAt)}
                  </span>
                </>
              ) : (
                <span className="t-caption text-ink-faint">No expiry</span>
              )}
            </div>
          </div>
        </section>

        {/* Documents — 28px section gap */}
        <section className="mt-7">
          <h2 className="t-overline mb-3 px-1 text-ink-faint">
            Shared documents
          </h2>
          <DocumentList token={data.token} documents={data.documents} />
        </section>

        {/* Footer */}
        <footer className="mt-auto pt-8 text-center">
          <p className="t-caption mx-auto max-w-sm text-ink-faint">
            These documents were shared securely via INO. Do not forward this
            link — it is private and time-limited.
          </p>
        </footer>
      </main>
    </div>
  );
}
