// Shared building blocks for the flagship templates: timeline, theme, safe zones,
// brand treatment, price, CTA, image reveals and colour transitions.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {SAFE} from '../tokens';
import {FramedCamera} from './FramedCamera';
import {SANS, SERIF} from './fonts';
import {EASE_OUT, mix, progress} from './type';

// Scenes are authored on a 450-frame (15 s) timeline and scaled to the requested duration.
export function useTimeline() {
  const {durationInFrames} = useVideoConfig();
  return (useCurrentFrame() * 450) / durationInFrames;
}

export function useTheme(brand) {
  const c = brand.colors || {};
  return {paper: c.secondary || '#FBF7F2', ink: c.primary || '#2B1D12', accent: c.accent || '#B8860B'};
}

export const COLUMN = {position: 'absolute', left: SAFE.left, right: SAFE.right};
export const caps = (size = 26, spacing = 7) => ({fontFamily: SANS, fontSize: size, letterSpacing: spacing, textTransform: 'uppercase'});

// Typographic brand treatment, used until a verified logo file exists.
export function Wordmark({name, size = 27, color, style = {}}) {
  return <div style={{...caps(size, 9), textAlign: 'center', color, ...style}}>{name}</div>;
}

// Price plus the conditions that qualify it. No strikethrough: compare-at values
// are not shown unless a merchant has verified the discount.
export function PriceBlock({product, size = 70, note = 27, align = 'center'}) {
  const facts = product.facts || {};
  return (
    <div style={{textAlign: align, fontFamily: SANS}}>
      <div style={{fontWeight: 500, fontSize: size, lineHeight: 1.15}}>{product.priceLabel}</div>
      <div style={{fontSize: note, lineHeight: 1.45}}>
        {facts.xlPricing ? <div>{facts.xlPricing}</div> : null}
        {facts.dispatch ? <div>{facts.dispatch}</div> : null}
      </div>
    </div>
  );
}

// Solid or outlined button with an optional single light sweep across the button only.
export function Cta({t, at, label, background, color, outline = false, sweepAt}) {
  const enter = progress(t, at, at + 26, EASE_OUT);
  const sweep = sweepAt === undefined ? 0 : progress(t, sweepAt, sweepAt + 34);
  return (
    <div
      style={{
        display: 'inline-block',
        position: 'relative',
        overflow: 'hidden',
        padding: '26px 68px',
        background: outline ? 'transparent' : background,
        border: `3px solid ${background}`,
        ...caps(31, 6),
        color: outline ? background : color,
        fontWeight: 500,
        opacity: enter,
        transform: `translateY(${mix(22, 0, enter)}px)`,
      }}
    >
      {label}
      {sweep > 0 && sweep < 1 ? (
        <div style={{position: 'absolute', top: 0, bottom: 0, width: 90, left: `${mix(-30, 115, sweep)}%`, transform: 'skewX(-18deg)', background: 'rgba(255,255,255,0.22)'}} />
      ) : null}
    </div>
  );
}

// Directional mask reveal. `p` runs 0 to 1.
export function Mask({p, from = 'left', children, style = {}}) {
  const hidden = `${(1 - p) * 100}%`;
  const inset = {left: `0 ${hidden} 0 0`, right: `0 0 0 ${hidden}`, top: `0 0 ${hidden} 0`, bottom: `${hidden} 0 0 0`}[from];
  return <AbsoluteFill style={{clipPath: `inset(${inset})`, ...style}}>{children}</AbsoluteFill>;
}

// Colour band that leads a skewed wipe to the next full-screen composition.
export function ColourWipe({p, colour, children}) {
  if (p <= 0) return null;
  const edge = mix(130, -30, p);
  const clip = (x) => `polygon(${x}% 0, 160% 0, 160% 100%, ${x - 22}% 100%)`;
  return (
    <>
      {p < 1 ? <AbsoluteFill style={{background: colour, clipPath: clip(edge - 9)}} /> : null}
      <AbsoluteFill style={{clipPath: p < 1 ? clip(edge) : 'none'}}>{children}</AbsoluteFill>
    </>
  );
}

// Framed photograph with a hairline keyline: the editorial split/detail layout.
export function Plate({src, frame, camera, keyline}) {
  return (
    <>
      <div style={{position: 'absolute', left: frame.x - 14, top: frame.y - 14, width: frame.width + 28, height: frame.height + 28, border: `1.5px solid ${keyline}`}} />
      <FramedCamera src={src} frame={frame} camera={camera} />
    </>
  );
}

export {SERIF, SANS};
