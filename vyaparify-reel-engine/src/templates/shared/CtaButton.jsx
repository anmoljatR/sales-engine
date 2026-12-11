import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';

// Purchase call-to-action. A gentle pulse keeps it visible without
// flashing; the pulse is skipped entirely when pulse is false.
export function CtaButton({label, background = '#c8102e', color = '#ffffff', appearAt = 0, pulse = true, fontSize = 48}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame: frame - appearAt, fps, config: {damping: 18, stiffness: 160}});
  const beat = pulse ? 1 + 0.025 * Math.sin(((frame - appearAt) / fps) * Math.PI * 2) : 1;

  return (
    <div
      style={{
        transform: `scale(${enter * beat})`,
        opacity: Math.min(1, enter),
        display: 'inline-block',
        background,
        color,
        padding: '26px 64px',
        borderRadius: 16,
        fontFamily: 'Helvetica Neue, Arial, sans-serif',
        fontSize,
        fontWeight: 800,
        letterSpacing: 1,
        textTransform: 'uppercase',
        boxShadow: '0 20px 50px rgba(0,0,0,0.35)',
      }}
    >
      {label}
    </div>
  );
}

export default CtaButton;
