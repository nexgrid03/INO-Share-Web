import { InoLogo } from './InoLogo';

/** Full-screen loading state shown while share metadata is being fetched. */
export function Loading() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 px-6">
      <InoLogo />
      <div className="w-full max-w-md space-y-4" aria-hidden="true">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-3/4" />
      </div>
      <p className="flex items-center gap-2 text-sm text-slate-500" role="status">
        <span className="h-2 w-2 animate-ping rounded-full bg-ino-green-500" />
        Loading secure share…
      </p>
    </main>
  );
}

function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-slate-200/70 ${className}`}
    >
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent" />
    </div>
  );
}
