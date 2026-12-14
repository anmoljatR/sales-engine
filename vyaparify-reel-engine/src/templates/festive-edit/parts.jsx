import React from 'react';
import {Img, continueRender, delayRender} from 'remotion';
import pinyon from '@fontsource/pinyon-script/files/pinyon-script-latin-400-normal.woff2';
import {loadFonts, SANS, SERIF} from '../shared/flagship/fonts';
import {EASE_OUT, progress} from '../shared/flagship/type';

// The Festive Edit design system: a cusped arch, a dot-diamond motif taken from
// the Bandhani print, script over tracked capitals. Shared by video and formats.

loadFonts();
if (typeof document !== 'undefined') {
  const handle = delayRender('script font');
  new FontFace('Festive Script', `url(${pinyon})`)
    .load()
    .then((f) => document.fonts.add(f))
    .then(() => continueRender(handle));
}

export const SETTLED = 100000;
const PALETTE = {deep: '#0E3A30', accent: '#520E1D', gold: '#C29A55', goldLight: '#E2C48A', ivory: '#F5ECDD', ink: '#2A150F'};
// Crop positions in 1023 x 1537 photo coordinates, art-directed for the pilot.
const FRAMING = {
  opening: {x: 30, y: 20, scale: 0.95},
  detail: {x: 240, y: 520, scale: 1.75},
  inset: {x: 320, y: 410, scale: 1.9},
  finish: {x: 40, y: 55, scale: 0.76},
};

const list = (value) => (value || '').split('|').map((v) => v.trim()).filter(Boolean);

export function content({brand, product, media, copy = {}}) {
  const facts = product.facts || {};
  const custom = copy.headline && copy.headline !== product.name ? copy.headline : null;
  // A merchant headline replaces the opening: all but its last word set in capitals.
  const words = (custom || '').split(' ');
  const opening = custom ? [words.slice(0, -1).join(' '), words[words.length - 1]] : list(facts.festiveOpening);
  return {
    hero: media.images[0]?.url,
    cutout: media.cutout?.url,
    framing: {...FRAMING, ...(product.framing || {})},
    colors: {...PALETTE, ...(product.palette || {})},
    brand: brand.businessName,
    name: facts.shortName || product.name,
    colourName: facts.colourName || '',
    price: product.priceLabel,
    terms: [facts.xlShort || facts.xlPricing, facts.dispatchShort || facts.dispatch].filter(Boolean).join(' · '),
    cta: copy.cta || 'Shop now',
    opening,
    details: list(facts.festiveDetails),
    notes: list(facts.festiveNotes),
    statement: list(facts.festiveStatement),
    features: list(facts.shortFeatures).map((f) => f.replace(/\.$/, '')),
  };
}

export const abs = (style) => ({position: 'absolute', ...style});
export const fit = (text = '', size, chars) => (text.length <= chars ? size : Math.floor((size * chars) / text.length));
export const caps = (size, spacing = 9) => ({fontFamily: SANS, fontSize: size, letterSpacing: spacing, textTransform: 'uppercase', whiteSpace: 'nowrap', lineHeight: 1.4});
export const serif = (size) => ({fontFamily: SERIF, fontSize: size, lineHeight: 1.1});
export const sans = (size) => ({fontFamily: SANS, fontSize: size, lineHeight: 1.45});
export const script = (size, colour) => ({fontFamily: "'Festive Script', cursive", fontSize: size, lineHeight: 1, color: colour});
export const centred = (width, top) => ({left: 0, width, top, textAlign: 'center', whiteSpace: 'nowrap'});

export const rise = (t, at, distance = 30, length = 26) => {
  const p = progress(t, at, at + length, EASE_OUT);
  return {opacity: p, transform: `translateY(${(1 - p) * distance}px)`};
};
// Script is revealed left to right, like a pen stroke.
export const write = (t, at, length = 34) => {
  const p = progress(t, at, at + length);
  return {clipPath: p >= 1 ? 'none' : `inset(-30% ${(1 - p) * 100}% -40% -5%)`};
};

// A pointed arch with scalloped cusps, in local coordinates of a w x h box.
export function archPath(w, h) {
  const spring = w * 0.56;
  const mid = w / 2;
  const left = [[0, spring], [mid * 0.06, spring * 0.68], [mid * 0.24, spring * 0.4], [mid * 0.54, spring * 0.2], [mid, 0]];
  const right = left.slice(0, -1).reverse().map(([x, y]) => [w - x, y]);
  const points = [...left, ...right];
  let d = `M 0 ${h} L 0 ${spring}`;
  for (let i = 1; i < points.length; i += 1) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const length = Math.hypot(x1 - x0, y1 - y0);
    let nx = (y1 - y0) / length;
    let ny = -(x1 - x0) / length;
    if (nx * (cx - mid) + ny * (cy - spring) < 0) {
      nx = -nx;
      ny = -ny;
    }
    d += ` Q ${cx + nx * length * 0.2} ${cy + ny * length * 0.2} ${x1} ${y1}`;
  }
  return `${d} L ${w} ${h}`;
}

// Gold keylines that draw themselves from the base to the apex.
export function ArchLines({box, offsets = [18, 30], colour, draw = 1}) {
  return offsets.map((o, i) => (
    <svg key={o} width={box.width + o * 2} height={box.height + o} style={abs({left: box.left - o, top: box.top - o, overflow: 'visible'})}>
      <path d={archPath(box.width + o * 2, box.height + o)} fill="none" stroke={colour} strokeWidth={i === 0 ? 2.5 : 1} pathLength={1} strokeDasharray={draw >= 1 ? 'none' : `${draw / 2} ${1 - draw} ${draw / 2}`} />
    </svg>
  ));
}

export const clipArch = (width, height) => `path('${archPath(width, height)} Z')`;

export function ArchPhoto({src, box, view, zoom = 1}) {
  const {x, y, scale} = view;
  return (
    <div style={abs({...box, overflow: 'hidden', clipPath: clipArch(box.width, box.height)})}>
      <Img
        src={src}
        style={abs({left: -x * scale, top: -y * scale, width: 1023 * scale, height: 1537 * scale, maxWidth: 'none', objectFit: 'cover', transform: `scale(${zoom})`, transformOrigin: `${x * scale + box.width / 2}px ${y * scale + box.height / 2}px`})}
      />
    </div>
  );
}

export function Motif({x, y, size = 64, colour, style = {}}) {
  return (
    <svg width={size} height={size} viewBox="-3 -3 6 6" style={{...abs({left: x - size / 2, top: y - size / 2}), ...style}}>
      {[[0, -2], [-1, -1], [1, -1], [-2, 0], [0, 0], [2, 0], [-1, 1], [1, 1], [0, 2]].map(([px, py]) => (
        <rect key={`${px},${py}`} x={px - 0.3} y={py - 0.3} width={0.6} height={0.6} transform={`rotate(45 ${px} ${py})`} fill="none" stroke={colour} strokeWidth={9.6 / size} />
      ))}
    </svg>
  );
}

export function Rule({mid = 540, top, width = 120, colour, grow = 1}) {
  return (
    <>
      <div style={abs({left: mid - 26 - width * grow, top, width: width * grow, height: 1.5, background: colour})} />
      <div style={abs({left: mid + 26, top, width: width * grow, height: 1.5, background: colour})} />
      <Motif x={mid} y={top} size={34} colour={colour} style={{opacity: grow}} />
    </>
  );
}
