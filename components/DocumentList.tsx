import type { ShareDocument } from '@/lib/types';
import { DocumentCard } from './DocumentCard';
import { DocumentIcon } from './icons';

export function DocumentList({
  token,
  documents,
}: {
  token: string;
  documents: ShareDocument[];
}) {
  if (documents.length === 0) {
    return (
      <div className="ino-empty">
        <DocumentIcon className="mx-auto h-8 w-8 text-brand-ink" />
        <p className="t-body mt-3 text-ink-secondary">
          No documents are attached to this share.
        </p>
      </div>
    );
  }

  return (
    <ul className="ino-stack-card flex flex-col">
      {documents.map((doc, i) => (
        <div key={doc.id || `${doc.name}-${i}`} className="animate-fade-in">
          <DocumentCard token={token} doc={doc} index={i} />
        </div>
      ))}
    </ul>
  );
}
