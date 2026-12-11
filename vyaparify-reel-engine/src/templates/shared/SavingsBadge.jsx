import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

// Urgency / savings callout. Swings in from the top-right corner with spring
// physics, settling at a slight rotation for a "sticker" feel.
export function SavingsBadge({ label, sublabel = '', background = '#c8102e', color = '#ffffff', appearAt = 0 }) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - appearAt, fps, config: {damping: 11, stiffness: 130}});
  const rotate = interpolate(p, [0, 1], [30, 7]);

  return (
    <div
      style={{
        position: 'absolute',
        top: '36%',
        right: 60,
        transform: `scale(${p}) rotate(${rotate}deg)`,
        transformOrigin: 'top right',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          width: 300,
          height: 300,
          borderRadius: '50%',
          background,
          color,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'Helvetica Neue, Arial, sans-serif',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
          textAlign: 'center',
          padding: 20,
          boxSizing: 'border-box',
        }}
      >
        <div style={{fontSize: 22, fontWeight: 800, letterSpacing: 3, textTransform: 'uppercase', marginBottom: 6}}>
          {sublabel || 'Limited Time'}
        </div>
        <div style={{fontSize: 54, fontWeight: 900, letterSpacing: -2, lineHeight: 1}}>{label}</div>
      </div>
    </div>
  );
}

export default SavingsBadge;
