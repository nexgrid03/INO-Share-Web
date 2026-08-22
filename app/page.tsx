import type { Metadata } from 'next';
import { InoLogo } from '@/components/InoLogo';
import { ShieldIcon } from '@/components/icons';

export const metadata: Metadata = {
  title: 'INO Secure Share',
};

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
          <InoLogo />
        </div>

        <div className="ino-card ino-card--lg mt-8 px-6 py-8">
          <div className="flex justify-center">
            <span className="ino-terminal-badge">
              <ShieldIcon className="h-11 w-11" />
            </span>
          </div>

          <h1 className="t-section mt-6 text-ink">Secure document sharing</h1>

          <p className="t-body mx-auto mt-3 max-w-sm text-ink-secondary">
            Open the share link from your QR code or message to view and download
            the documents shared with you. Links are private and time-limited.
          </p>

          <div className="mt-6 flex justify-center">
            <span className="ino-pill">
              <ShieldIcon className="h-3.5 w-3.5" />
              Private &amp; time-limited
            </span>
          </div>
        </div>

        <p className="t-caption mt-8 text-ink-faint">Secured by INO</p>
      </div>
    </main>
  );
}
