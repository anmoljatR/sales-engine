import React from 'react';
import {Easing, interpolate} from 'remotion';

export const EASE = Easing.bezier(0.65, 0, 0.35, 1);
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);

export function progress(t, from, to, easing = EASE) {
  return interpolate(t, [from, to], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing});
}

export const mix = (a, b, p) => a + (b - a) * p;

export function mixObject(a, b, p) {
  return Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], p)]));
}

// A line of type that rises out of a mask, and optionally leaves upward.
export function RiseLine({t, at, out, children, style = {}}) {
  const enter = progress(t, at, at + 24, EASE_OUT);
  const leave = out === undefined ? 0 : progress(t, out, out + 14);
  return (
    <div style={{overflow: 'hidden', paddingBottom: '0.14em', marginBottom: '-0.14em', ...style}}>
      <div style={{transform: `translateY(${(1 - enter) * 115 - leave * 115}%)`, opacity: enter === 0 ? 0 : 1 - leave}}>
        {children}
      </div>
    </div>
  );
}
