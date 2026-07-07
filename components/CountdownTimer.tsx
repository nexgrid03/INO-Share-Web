'use client';

import { useEffect, useState } from 'react';
import { computeCountdown, type Countdown } from '@/lib/format';
import { ClockIcon } from './icons';

/**
 * Live expiry countdown. Ticks every second and calls `onExpire` once when it
 * reaches zero so the parent can flip the page into the "expired" state without
 * a reload.
 */
export function CountdownTimer({
  expiresAt,
  onExpire,
}: {
  expiresAt: string;
  onExpire?: () => void;
}) {
  const [countdown, setCountdown] = useState<Countdown | null>(null);

  useEffect(() => {
    let fired = false;
    const tick = () => {
      const next = computeCountdown(expiresAt, Date.now());
      setCountdown(next);
      if (next.expired && !fired) {
        fired = true;
        onExpire?.();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt, onExpire]);

  // Avoid hydration mismatch: render a stable placeholder until mounted.
  if (!countdown) {
    return <TimerShell urgent={false}>—</TimerShell>;
  }

  if (countdown.expired) {
    return <TimerShell urgent>Expired</TimerShell>;
  }

  const urgent = countdown.totalMs < 60 * 60 * 1000; // < 1 hour left
  const parts: Array<[number, string]> = [];
  if (countdown.days > 0) parts.push([countdown.days, 'd']);
  parts.push([countdown.hours, 'h']);
  parts.push([countdown.minutes, 'm']);
  parts.push([countdown.seconds, 's']);

  return (
    <TimerShell urgent={urgent}>
      <span className="flex items-baseline gap-1 tabular-nums">
        {parts.map(([value, unit], i) => (
          <span key={unit} className="flex items-baseline">
            <span className="font-bold">{i === 0 ? value : pad(value)}</span>
            <span className="ml-0.5 text-xs font-medium opacity-70">{unit}</span>
          </span>
        ))}
      </span>
    </TimerShell>
  );
}

function TimerShell({
  urgent,
  children,
}: {
  urgent: boolean;
  children: React.ReactNode;
}) {
  return (
    <span
      role="timer"
      aria-live="off"
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${
        urgent
          ? 'bg-amber-100 text-amber-800'
          : 'bg-ino-blue-50 text-ino-blue-700'
      }`}
    >
      <ClockIcon className="h-4 w-4" />
      {children}
    </span>
  );
}

function pad(n: number): string {
  return n.toString().padStart(2, '0');
}
