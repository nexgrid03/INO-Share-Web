import type { ReactNode } from 'react';
import { InoLogo } from './InoLogo';
import { AlertIcon, BanIcon, ClockIcon, SearchOffIcon } from './icons';

type StatusKind = 'expired' | 'revoked' | 'not_found' | 'error';

/** `badge` picks the tonal variant of the 104px circular icon holder. */
const CONFIG: Record<
  StatusKind,
  { title: string; message: string; icon: ReactNode; badge: string }
> = {
  expired: {
    title: 'This share has expired',
    message:
      'The link you followed is no longer active. Ask the sender to generate a new share link.',
    icon: <ClockIcon className="h-11 w-11" />,
    badge: 'ino-terminal-badge--warning',
  },
  revoked: {
    title: 'This share was revoked',
    message:
      'Access to these documents has been withdrawn by the owner and is no longer available.',
    icon: <BanIcon className="h-11 w-11" />,
    badge: 'ino-terminal-badge--error',
  },
  not_found: {
    title: 'Share not found',
    message:
      'We couldn’t find a share for this link. It may have been deleted, or the link may be incorrect.',
    icon: <SearchOffIcon className="h-11 w-11" />,
    badge: 'ino-terminal-badge--neutral',
  },
  error: {
    title: 'Something went wrong',
    message:
      'We couldn’t load this share right now. Please check your connection and try again.',
    icon: <AlertIcon className="h-11 w-11" />,
    badge: '',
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
    <main className="ino-shell ino-shell--center">
      <div className="w-full max-w-md animate-fade-in">
        <div className="flex justify-center">
          <InoLogo size={64} className="ino-bob" />
        </div>

        <div className="ino-card ino-card--lg mt-8 px-6 py-8">
          <div className="flex justify-center">
            <span className={`ino-terminal-badge ${c.badge}`}>{c.icon}</span>
          </div>

          <h1 className="ino-terminal-title mt-6 text-ink">{c.title}</h1>

          <p className="ino-terminal-body mx-auto mt-3 max-w-sm text-ink-secondary">
            {detail || c.message}
          </p>

          {kind === 'error' && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="ino-btn ino-btn-primary ino-btn--inline mt-6 w-full"
            >
              Try again
            </button>
          )}
        </div>

        <p className="t-caption mt-8 text-ink-faint">Secured by INO</p>
      </div>
    </main>
  );
}
