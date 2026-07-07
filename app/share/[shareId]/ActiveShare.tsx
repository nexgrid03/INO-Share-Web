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
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 pb-16 pt-6 sm:px-6">
      {/* Top bar */}
      <header className="flex items-center justify-between">
        <InoLogo />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-ino-green-50 px-3 py-1 text-xs font-medium text-ino-green-700">
          <ShieldIcon className="h-3.5 w-3.5" />
          Secure share
        </span>
      </header>

      {/* Summary card */}
      <section className="mt-6 animate-fade-in overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="bg-gradient-to-r from-ino-green-600 to-ino-blue-500 px-5 py-5 text-white sm:px-6">
          <h1 className="text-lg font-bold sm:text-xl">
            {data.title || 'Documents shared with you'}
          </h1>
          <p className="mt-1 text-sm text-white/85">
            Review, view and download the files below.
          </p>
        </div>

        <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
            <DocumentIcon className="h-5 w-5 text-ino-green-600" />
            {count} {count === 1 ? 'document' : 'documents'}
          </span>

          <div className="flex flex-col gap-1 sm:items-end">
            {data.expiresAt ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Expires in</span>
                  <CountdownTimer expiresAt={data.expiresAt} onExpire={onExpire} />
                </div>
                <span className="text-[11px] text-slate-400">
                  {formatDateTime(data.expiresAt)}
                </span>
              </>
            ) : (
              <span className="text-xs text-slate-400">No expiry</span>
            )}
          </div>
        </div>
      </section>

      {/* Documents */}
      <section className="mt-5">
        <h2 className="mb-2.5 px-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
          Shared documents
        </h2>
        <DocumentList shareId={data.shareId} documents={data.documents} />
      </section>

      {/* Footer */}
      <footer className="mt-auto pt-10 text-center">
        <p className="text-xs text-slate-400">
          These documents were shared securely via INO. Do not forward this link —
          it is private and time-limited.
        </p>
      </footer>
    </div>
  );
}
