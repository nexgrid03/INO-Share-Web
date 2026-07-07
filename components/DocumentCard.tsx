'use client';

import { useState } from 'react';
import type { ShareDocument } from '@/lib/types';
import { fileKind, formatBytes } from '@/lib/format';
import { DownloadIcon, EyeIcon, SpinnerIcon } from './icons';

/**
 * A single shared document row with View + Download actions.
 *
 * SECURITY: Both actions hit our OWN origin proxy (`/api/file/...`). No bucket
 * path or signed URL is ever present in the DOM or network tab — the Supabase
 * function resolves and streams the bytes server-side.
 */
export function DocumentCard({
  shareId,
  doc,
  index,
}: {
  shareId: string;
  doc: ShareDocument;
  index: number;
}) {
  const [downloading, setDownloading] = useState(false);

  const viewUrl = fileProxyUrl(shareId, doc.id, false);
  const downloadUrl = fileProxyUrl(shareId, doc.id, true);
  const kind = fileKind(doc.name, doc.mimeType);
  const size = formatBytes(doc.sizeBytes);

  return (
    <li
      className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-card transition hover:border-ino-green-200 hover:shadow-card-hover sm:gap-4 sm:p-4"
      style={{ animationDelay: `${index * 40}ms` }}
    >
      <span
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-ino-green-50 to-ino-blue-50 text-[10px] font-bold tracking-wide text-ino-green-700 sm:h-12 sm:w-12 sm:text-xs"
        aria-hidden="true"
      >
        {kind}
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-800 sm:text-base">
          {doc.name}
        </p>
        <p className="mt-0.5 text-xs text-slate-500">
          {[kind, size].filter(Boolean).join(' · ')}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <a
          href={viewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-ino-blue-200 bg-ino-blue-50 px-2.5 py-2 text-sm font-medium text-ino-blue-700 transition hover:bg-ino-blue-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-ino-blue-400 sm:px-3"
          aria-label={`View ${doc.name}`}
        >
          <EyeIcon className="h-4 w-4" />
          <span className="hidden sm:inline">View</span>
        </a>

        <a
          href={downloadUrl}
          download={doc.name}
          onClick={() => {
            setDownloading(true);
            // The browser handles the download; clear the spinner shortly after.
            window.setTimeout(() => setDownloading(false), 2500);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-ino-green-600 px-2.5 py-2 text-sm font-semibold text-white transition hover:bg-ino-green-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-ino-green-400 sm:px-3"
          aria-label={`Download ${doc.name}`}
        >
          {downloading ? (
            <SpinnerIcon className="h-4 w-4" />
          ) : (
            <DownloadIcon className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">Download</span>
        </a>
      </div>
    </li>
  );
}

/** Build the same-origin proxy URL for a document action. */
function fileProxyUrl(shareId: string, documentId: string, download: boolean): string {
  const params = new URLSearchParams();
  if (download) params.set('download', '1');
  const qs = params.toString();
  return `/api/file/${encodeURIComponent(shareId)}/${encodeURIComponent(documentId)}${
    qs ? `?${qs}` : ''
  }`;
}
