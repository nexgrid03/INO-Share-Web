import type { Metadata } from 'next';
import { InoLogo } from '@/components/InoLogo';
import { ClockIcon, EyeIcon, LockIcon, ShieldIcon } from '@/components/icons';

export const metadata: Metadata = {
  title: 'INO Secure Share',
};

const FEATURES = [
  { icon: LockIcon, label: 'Private' },
  { icon: ClockIcon, label: 'Time-limited' },
  { icon: EyeIcon, label: 'View once' },
];

/**
 * Root landing page. This app is designed to be reached via a share link
 * (/s/[token]) — usually from a QR code — so the root is a simple,
 * branded explainer rather than an app entry point.
 */
export default function HomePage() {
  return (
    <main className="ino-shell ino-shell--center">
      <div className="w-full max-w-md animate-fade-in">
        <div className="flex justify-center">
          <InoLogo size={96} className="ino-bob" />
        </div>

        <div className="ino-card ino-card--lg mt-8 px-6 py-8">
          <h1 className="t-section text-ink">Secure document sharing</h1>

          <p className="t-body mx-auto mt-3 max-w-sm text-ink-secondary">
            Open the share link from your QR code or message to view and download
            the documents shared with you. Links are private and time-limited.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3">
            {FEATURES.map(({ icon: Icon, label }, i) => (
              <div
                key={label}
                className="ino-inset animate-fade-in flex flex-col items-center gap-2 px-2 py-4"
                style={{ animationDelay: `${150 + i * 90}ms` }}
              >
                <span className="ino-tile ino-tile--sm">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="t-caption font-bold text-ink-secondary">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <p className="t-caption mt-8 inline-flex items-center gap-1.5 text-ink-faint">
          <ShieldIcon className="h-3.5 w-3.5" />
          Secured by INO
        </p>
      </div>
    </main>
  );
}
