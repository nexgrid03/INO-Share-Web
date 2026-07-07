import type { ShareDocument } from '@/lib/types';
import { DocumentCard } from './DocumentCard';
import { DocumentIcon } from './icons';

export function DocumentList({
  shareId,
  documents,
}: {
  shareId: string;
  documents: ShareDocument[];
}) {
  if (documents.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-8 text-center">
        <DocumentIcon className="mx-auto h-8 w-8 text-slate-400" />
        <p className="mt-2 text-sm text-slate-500">
          No documents are attached to this share.
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-2.5">
      {documents.map((doc, i) => (
        <div key={doc.id || `${doc.name}-${i}`} className="animate-fade-in">
          <DocumentCard shareId={shareId} doc={doc} index={i} />
        </div>
      ))}
    </ul>
  );
}
