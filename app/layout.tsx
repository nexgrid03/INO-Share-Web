import type { Metadata, Viewport } from 'next';
import { Manrope } from 'next/font/google';
import './globals.css';

/** Manrope is the app's only typeface. Weights 500–800 only — the INO design
 *  system has no light or regular text, so no 400 weight is loaded. */
const manrope = Manrope({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-manrope',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'INO Secure Share',
  description: 'Securely view and download documents shared with you via INO.',
  robots: { index: false, follow: false },
  icons: { icon: '/favicon.svg' },
};

export const viewport: Viewport = {
  // Matches --brand so the mobile browser chrome blends into the aqua wash.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#B3E0E0' },
    { media: '(prefers-color-scheme: dark)', color: '#0A1926' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={manrope.variable}>
      <body>{children}</body>
    </html>
  );
}
