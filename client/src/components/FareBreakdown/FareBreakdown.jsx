import React from 'react';
import { IndianRupee, Users, ShieldAlert, TrendingDown, Briefcase } from 'lucide-react';

export default function FareBreakdown({ totalFare = 120, passengerCount = 1, showTable = true, fareBuffer = 0 }) {
  const base = Number(totalFare) || 120;
  const buffer = Math.max(0, Number(fareBuffer) || 0);
  const fare = base + buffer;
  const count = Math.max(1, Math.min(4, Number(passengerCount) || 1));
  const perPerson = Math.round(fare / count);
  const savings = Math.max(0, fare - perPerson);

  const splitOptions = [
    { passengers: 2, perPerson: Math.round(fare / 2), saving: fare - Math.round(fare / 2) },
    { passengers: 3, perPerson: Math.round(fare / 3), saving: fare - Math.round(fare / 3) },
    { passengers: 4, perPerson: Math.round(fare / 4), saving: fare - Math.round(fare / 4) }
  ];

  return (
    <div
      style={{
        backgroundColor: 'var(--card-bg)',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border)',
        padding: '16px',
        boxShadow: 'var(--shadow-sm)'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div>
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            ESTIMATED SPLIT
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginTop: '2px' }}>
            <span style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-primary)' }}>
              ₹{perPerson}
            </span>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>/ person</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
          {savings > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 10px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'var(--green-light)',
                color: 'var(--green)',
                fontSize: '12px',
                fontWeight: 700
              }}
            >
              <TrendingDown size={14} />
              <span>Saves ₹{savings}</span>
            </div>
          )}
          {buffer > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '3px 8px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'var(--blue-light)',
                color: 'var(--blue)',
                fontSize: '11px',
                fontWeight: 700
              }}
            >
              <Briefcase size={12} />
              <span>+₹{buffer} Peak Buffer</span>
            </div>
          )}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 12px',
          backgroundColor: 'var(--surface)',
          borderRadius: 'var(--radius-sm)',
          fontSize: '12px',
          color: 'var(--text-secondary)',
          marginBottom: showTable ? '14px' : '0'
        }}
      >
        <Users size={14} />
        <span>Based on {count} {count === 1 ? 'student' : 'students'} sharing ₹{fare} auto fare {buffer > 0 ? `(₹${base} base + ₹${buffer} buffer)` : ''}</span>
      </div>

      {showTable && (
        <div style={{ marginTop: '10px' }}>
          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
            FAIR SHARE SCHEDULE
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            {splitOptions.map((opt) => (
              <div
                key={opt.passengers}
                style={{
                  border: opt.passengers === count ? '2px solid var(--blue)' : '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '8px 6px',
                  textAlign: 'center',
                  backgroundColor: opt.passengers === count ? 'var(--blue-light)' : 'var(--surface)'
                }}
              >
                <div style={{ fontSize: '11px', fontWeight: 600, color: opt.passengers === count ? 'var(--blue)' : 'var(--text-secondary)' }}>
                  {opt.passengers} Riders
                </div>
                <div style={{ fontSize: '16px', fontWeight: 800, marginTop: '2px', color: 'var(--text-primary)' }}>
                  ₹{opt.perPerson}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: '6px',
          marginTop: '12px',
          fontSize: '11px',
          color: 'var(--text-muted)'
        }}
      >
        <ShieldAlert size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
        <span>Beeline does not collect payments. Fares are calculated estimates and must be paid offline directly to the auto driver.</span>
      </div>
    </div>
  );
}
