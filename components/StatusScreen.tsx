import type { ReactNode } from 'react';
import { InoLogo } from './InoLogo';
import { AlertIcon, BanIcon, ClockIcon, SearchOffIcon } from './icons';

type StatusKind = 'expired' | 'revoked' | 'not_found' | 'error';

const CONFIG: Record<
  StatusKind,
  { title: string; message: string; icon: ReactNode; accent: string; ring: string }
> = {
  expired: {
    title: 'This share has expired',
    message:
      'The link you followed is no longer active. Ask the sender to generate a new share link.',
    icon: <ClockIcon className="h-7 w-7" />,
    accent: 'text-amber-600',
    ring: 'bg-amber-100',
  },
  revoked: {
    title: 'This share was revoked',
    message:
      'Access to these documents has been withdrawn by the owner and is no longer available.',
    icon: <BanIcon className="h-7 w-7" />,
    accent: 'text-rose-600',
    ring: 'bg-rose-100',
  },
  not_found: {
    title: 'Share not found',
    message:
      'We couldn’t find a share for this link. It may have been deleted, or the link may be incorrect.',
    icon: <SearchOffIcon className="h-7 w-7" />,
    accent: 'text-slate-600',
    ring: 'bg-slate-100',
  },
  error: {
    title: 'Something went wrong',
    message:
      'We couldn’t load this share right now. Please check your connection and try again.',
    icon: <AlertIcon className="h-7 w-7" />,
    accent: 'text-ino-blue-600',
    ring: 'bg-ino-blue-100',
  },
};

export function StatusScreen({
  kind,
  detail,
  onRetry,
}: {
  kind: StatusKind;
  detail?: string;
  onRetry?: () => void;
}) {
  const c = CONFIG[kind];
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-md animate-fade-in rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-card">
        <div className="mb-6 flex justify-center">
          <InoLogo />
        </div>
        <div
          className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full ${c.ring} ${c.accent}`}
        >
          {c.icon}
        </div>
        <h1 className="text-xl font-bold text-slate-900">{c.title}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
          {detail || c.message}
        </p>

        {kind === 'error' && onRetry && (
          <button
            onClick={onRetry}
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-ino-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ino-green-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-ino-green-400"
          >
            Try again
          </button>
        )}
      </div>

      <p className="mt-8 text-xs text-slate-400">Secured by INO</p>
    </main>
  );
}
