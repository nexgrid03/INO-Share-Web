import { InoLogo } from './InoLogo';

/** Full-screen loading state shown while share metadata is being fetched. */
export function Loading() {
  return (
    <main className="ino-shell ino-shell--center">
      <div className="w-full max-w-md">
        <div className="flex justify-center">
          <InoLogo size={64} className="ino-bob" />
        </div>

        <div className="ino-stack-card mt-8 flex flex-col" aria-hidden="true">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-3/4" />
        </div>

        <div
          className="mt-8 flex flex-col items-center gap-3"
          role="status"
        >
          <span className="ino-spinner" />
          <span className="t-caption text-ink-secondary">
            Loading secure share…
          </span>
        </div>
      </div>
    </main>
  );
}

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`ino-skeleton ${className}`} />;
}
