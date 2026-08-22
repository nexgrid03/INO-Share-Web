'use client';

import { useState } from 'react';
import type { ShareDocument } from '@/lib/types';
import { fileKind, formatBytes } from '@/lib/format';
import { DownloadIcon, EyeIcon } from './icons';

/**
 * A single shared document row with View + Download actions.
 *
 * SECURITY: Both actions hit our OWN origin proxy (`/api/file/...`). No bucket
 * path or signed URL is ever present in the DOM or network tab — the Supabase
 * function resolves and streams the bytes server-side.
 */
export function DocumentCard({
  token,
  doc,
  index,
}: {
  token: string;
  doc: ShareDocument;
  index: number;
}) {
  const [downloading, setDownloading] = useState(false);

  const viewUrl = fileProxyUrl(token, index, false);
  const downloadUrl = fileProxyUrl(token, index, true);
  const kind = fileKind(doc.name, doc.mimeType);
  const size = formatBytes(doc.sizeBytes);

  return (
    <li
      className="ino-card ino-card--interactive flex items-center gap-3 sm:gap-4"
      style={{ animationDelay: `${index * 40}ms` }}
    >
      {/* Icon tile: compact 44x44 on phones, full 52x52 from sm up. */}
      <span
        className="ino-tile ino-tile--sm sm:h-[52px] sm:w-[52px]"
        aria-hidden="true"
      >
        <span className="t-overline">{kind}</span>
      </span>

      <div className="min-w-0 flex-1">
        <p className="t-title-md truncate text-ink">{doc.name}</p>
        <p className="t-caption mt-0.5 text-ink-secondary">
          {[kind, size].filter(Boolean).join(' · ')}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <a
          href={viewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ino-btn ino-btn-ghost ino-btn--compact"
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
          className="ino-btn ino-btn-primary ino-btn--compact"
          aria-label={`Download ${doc.name}`}
        >
          {downloading ? (
            <span className="ino-spinner ino-spinner--sm ino-spinner--on-brand" />
          ) : (
            <DownloadIcon className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">Download</span>
        </a>
      </div>
    </li>
  );
}

/** Build the same-origin proxy URL for a document action by position index. */
function fileProxyUrl(token: string, index: number, download: boolean): string {
  const params = new URLSearchParams();
  if (download) params.set('mode', 'download');
  const qs = params.toString();
  return `/api/s/${encodeURIComponent(token)}/file/${index}${
    qs ? `?${qs}` : ''
  }`;
}
