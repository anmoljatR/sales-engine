import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';

// Character-by-character spring reveal. Words are inline-block so the text
// still wraps naturally inside the safe area.
export function AnimatedTitle({
  text = '',
  delay = 0,
  stagger = 1.2,
  color = '#ffffff',
  fontFamily = 'Helvetica Neue, Arial, sans-serif',
  fontSize = 96,
  fontWeight = 800,
  letterSpacing = -1,
  lineHeight = 1.05,
  align = 'left',
  textTransform = 'none',
  style = {},
}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  let charIndex = 0;

  const words = String(text).split(' ').filter(Boolean);

  return (
    <div
      style={{
        color,
        fontFamily,
        fontSize,
        fontWeight,
        letterSpacing,
        lineHeight,
        textAlign: align,
        textTransform,
        ...style,
      }}
    >
      {words.map((word, wi) => (
        <span key={`${word}-${wi}`} style={{display: 'inline-block', whiteSpace: 'pre', marginRight: '0.22em'}}>
          {Array.from(word).map((ch, ci) => {
            const i = charIndex++;
            const p = spring({
              frame: frame - delay - i * stagger,
              fps,
              config: {damping: 200, stiffness: 180},
            });
            return (
              <span
                key={`${wi}-${ci}`}
                style={{
                  display: 'inline-block',
                  opacity: p,
                  transform: `translateY(${(1 - p) * 60}px)`,
                  filter: `blur(${(1 - p) * 6}px)`,
                }}
              >
                {ch}
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
}

export default AnimatedTitle;
