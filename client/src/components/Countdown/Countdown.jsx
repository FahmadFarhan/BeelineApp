import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

export default function Countdown({ departureTime, onExpire, compact = false }) {
  const [timeLeft, setTimeLeft] = useState({ minutes: 0, seconds: 0, isExpired: false, totalSeconds: 0 });

  useEffect(() => {
    if (!departureTime) return;

    function calculate() {
      const target = new Date(departureTime).getTime();
      const now = Date.now();
      const diffMs = target - now;

      if (diffMs <= 0) {
        setTimeLeft({ minutes: 0, seconds: 0, isExpired: true, totalSeconds: 0 });
        if (onExpire) onExpire();
        return;
      }

      const totalSec = Math.floor(diffMs / 1000);
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;

      setTimeLeft({
        minutes: mins,
        seconds: secs,
        isExpired: false,
        totalSeconds: totalSec
      });
    }

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [departureTime, onExpire]);

  const isUrgent = timeLeft.totalSeconds > 0 && timeLeft.totalSeconds < 180; // Less than 3 mins

  if (compact) {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          fontWeight: 700,
          fontSize: '13px',
          color: timeLeft.isExpired ? 'var(--text-secondary)' : isUrgent ? 'var(--coral)' : 'var(--blue)'
        }}
      >
        <Clock size={13} />
        {timeLeft.isExpired
          ? 'Departed'
          : `${timeLeft.minutes}:${timeLeft.seconds < 10 ? '0' : ''}${timeLeft.seconds}`}
      </span>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '8px 14px',
        borderRadius: 'var(--radius-full)',
        backgroundColor: timeLeft.isExpired
          ? 'var(--surface)'
          : isUrgent
          ? 'var(--coral-light)'
          : 'var(--blue-light)',
        color: timeLeft.isExpired
          ? 'var(--text-secondary)'
          : isUrgent
          ? 'var(--coral)'
          : 'var(--blue)',
        fontSize: '14px',
        fontWeight: 600
      }}
    >
      <Clock size={16} />
      <span>
        {timeLeft.isExpired ? (
          'Ride departed'
        ) : (
          <>
            Departs in{' '}
            <strong style={{ fontVariantNumeric: 'tabular-nums' }}>
              {timeLeft.minutes}m {timeLeft.seconds < 10 ? '0' : ''}{timeLeft.seconds}s
            </strong>
          </>
        )}
      </span>
    </div>
  );
}
