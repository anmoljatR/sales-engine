import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';

// Animated horizontal strip of colour swatches that spring-reveal in sequence.
// swatches: Array<{ label: string, color: string }>
// Falls back to three neutral swatches when no data is supplied.
export function ColourSwatchStrip({ swatches = [], delay = 0, size = 80, gap = 28 }) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const items = swatches.length > 0
    ? swatches.slice(0, 8)
    : [
        {label: '', color: '#c8102e'},
        {label: '', color: '#1d1d1f'},
        {label: '', color: '#f5efe6'},
      ];

  return (
    <div style={{display: 'flex', gap, flexWrap: 'wrap', alignItems: 'flex-start'}}>
      {items.map((s, i) => {
        const p = spring({
          frame: frame - delay - i * 5,
          fps,
          config: {damping: 14, stiffness: 160},
        });
        return (
          <div
            key={`swatch-${i}`}
            style={{
              opacity: p,
              transform: `translateY(${(1 - p) * 48}px) scale(${0.5 + 0.5 * p})`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <div
              style={{
                width: size,
                height: size,
                borderRadius: '50%',
                background: s.color,
                border: '3px solid rgba(255,255,255,0.28)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
              }}
            />
            {s.label ? (
              <span
                style={{
                  color: '#ffffff',
                  fontFamily: 'Helvetica Neue, Arial, sans-serif',
                  fontSize: 26,
                  fontWeight: 500,
                  letterSpacing: 1,
                  textAlign: 'center',
                  maxWidth: size + 24,
                  lineHeight: 1.2,
                }}
              >
                {s.label}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export default ColourSwatchStrip;
