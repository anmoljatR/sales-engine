import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';

// Price pill with an optional struck-through compare-at price.
export function PriceTag({priceLabel, compareAtLabel, background = '#ffffff', color = '#111111', appearAt = 0, fontSize = 64}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - appearAt, fps, config: {damping: 14, stiffness: 140}});

  return (
    <div
      style={{
        transform: `scale(${p})`,
        opacity: Math.min(1, p),
        display: 'inline-flex',
        alignItems: 'baseline',
        gap: 22,
        background,
        color,
        padding: '18px 40px',
        borderRadius: 999,
        fontFamily: 'Helvetica Neue, Arial, sans-serif',
        boxShadow: '0 18px 40px rgba(0,0,0,0.25)',
      }}
    >
      <span style={{fontSize, fontWeight: 800, letterSpacing: -1}}>{priceLabel}</span>
      {compareAtLabel ? (
        <span style={{fontSize: Math.round(fontSize * 0.45), fontWeight: 500, textDecoration: 'line-through', opacity: 0.6}}>
          {compareAtLabel}
        </span>
      ) : null}
    </div>
  );
}

export default PriceTag;
