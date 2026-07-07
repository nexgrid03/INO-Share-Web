import type { Metadata } from 'next';
import { InoLogo } from '@/components/InoLogo';
import { ShieldIcon } from '@/components/icons';

export const metadata: Metadata = {
  title: 'INO Secure Share',
};

/**
 * Root landing page. This app is designed to be reached via a share link
 * (/share/[shareId]) — usually from a QR code — so the root is a simple,
 * branded explainer rather than an app entry point.
 */
export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center">
      <InoLogo className="scale-110" />
      <div className="mt-8 flex h-16 w-16 items-center justify-center rounded-full bg-ino-green-100 text-ino-green-600">
        <ShieldIcon className="h-8 w-8" />
      </div>
      <h1 className="mt-6 max-w-md text-2xl font-bold text-slate-900">
        Secure document sharing
      </h1>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-500">
        Open the share link from your QR code or message to view and download the
        documents shared with you. Links are private and time-limited.
      </p>
      <p className="mt-10 text-xs text-slate-400">Secured by INO</p>
    </main>
  );
}
