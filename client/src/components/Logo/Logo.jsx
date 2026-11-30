import React from 'react';

export default function Logo({ size = 'medium', showText = true }) {
  const dimensions = {
    small: { width: 36, height: 42, fontSize: 18 },
    medium: { width: 56, height: 68, fontSize: 24 },
    large: { width: 84, height: 102, fontSize: 32 }
  }[size] || { width: 56, height: 68, fontSize: 24 };

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center' }}>
      <svg
        width={dimensions.width}
        height={dimensions.height}
        viewBox="0 0 80 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer B frame */}
        <path
          d="M16 10 H44 C56 10 65 19 65 31 C65 41 58 48 48 50 C60 52 68 60 68 72 C68 84 58 92 44 92 H16 V10 Z"
          fill="var(--text-primary)"
        />
        {/* Top Pin Cutout */}
        <path
          d="M38 22 C32 22 28 26 28 32 C28 39 38 46 38 46 C38 46 48 39 48 32 C48 26 44 22 38 22 Z"
          fill="var(--bg-primary)"
        />
        <circle cx="38" cy="31" r="3.5" fill="var(--blue)" />

        {/* Bottom Pin Cutout */}
        <path
          d="M38 56 C32 56 28 60 28 66 C28 73 38 80 38 80 C38 80 48 73 48 66 C48 60 44 56 38 56 Z"
          fill="var(--bg-primary)"
        />
        <circle cx="38" cy="65" r="3.5" fill="var(--blue)" />
      </svg>
      {showText && (
        <span
          style={{
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: dimensions.fontSize,
            fontWeight: 800,
            letterSpacing: '-0.04em',
            color: 'var(--text-primary)',
            marginTop: '2px'
          }}
        >
          beeline
        </span>
      )}
    </div>
  );
}
