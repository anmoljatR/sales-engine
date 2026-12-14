import React from 'react';
import {Img, continueRender, delayRender} from 'remotion';
import dm400 from '@fontsource/dm-sans/files/dm-sans-latin-400-normal.woff2';
import dm700 from '@fontsource/dm-sans/files/dm-sans-latin-700-normal.woff2';
import dmExt400 from '@fontsource/dm-sans/files/dm-sans-latin-ext-400-normal.woff2';
import dmExt700 from '@fontsource/dm-sans/files/dm-sans-latin-ext-700-normal.woff2';
import italic from '@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2';
import {EASE_OUT, mix, progress} from '../shared/flagship/type';

// The Lifestyle Edit design system: heavy modern sans with an italic serif,
// olive, sand, terracotta and ivory, photo tiles cut from genuine photography.

if (typeof document !== 'undefined') {
  const handle = delayRender('lifestyle fonts');
  Promise.all(
    [['LsSans', dm400, '400', 'normal'], ['LsSans', dm700, '700', 'normal'], ['LsExt', dmExt400, '400', 'normal'], ['LsExt', dmExt700, '700', 'normal'], ['LsItalic', italic, '400', 'italic']].map(([family, url, weight, style]) =>
      new FontFace(family, `url(${url})`, {weight, style}).load().then((f) => document.fonts.add(f)),
    ),
  ).then(() => continueRender(handle));
}

export const SETTLED = 100000;
const PALETTE = {deep: '#4A5334', accent: '#A9532D', goldLight: '#E7D9C4', ivory: '#F7F2E8', ink: '#262320'};
// Crops in 1023 x 1537 photo coordinates, art-directed for the pilot photograph.
const FRAMING = {
  opening: {x: 95, y: 40, scale: 0.97},
  inset: {x: 330, y: 385, scale: 1.7},
  finishInset: {x: 70, y: 930, scale: 1.45},
  print: {x: 200, y: 640, scale: 1.6},
  detail: {x: 60, y: 1040, scale: 1.35},
  finish: {x: 320, y: 400, scale: 1.9},
  extra: {x: 470, y: 900, scale: 1.4},
};
// Where each feature label points, in photo coordinates.
const POINTS = [[690, 515], [600, 720], [650, 900], [770, 975]];

const list = (value) => (value || '').split('|').map((v) => v.trim()).filter(Boolean);

export function content({brand, product, media, copy = {}}) {
  const facts = product.facts || {};
  const hook = list(facts.lifestyleHook);
  const custom = copy.headline && copy.headline !== product.name ? copy.headline : null;
  return {
    hero: media.images[0]?.url,
    cutout: media.cutout?.url,
    framing: {...FRAMING, ...(product.framing || {})},
    points: product.points || POINTS,
    colors: {...PALETTE, ...(product.palette || {})},
    brand: brand.businessName,
    edit: facts.lifestyleEdit || 'The Lifestyle Edit',
    name: facts.shortName || product.name,
    colourName: facts.colourName || '',
    price: product.priceLabel,
    terms: [facts.xlShort || facts.xlPricing, facts.dispatchShort || facts.dispatch].filter(Boolean).join(' · '),
    cta: copy.cta || 'Shop now',
    hook: custom ? [custom, ''] : [hook[0] || '', hook[1] || ''],
    styleTitle: facts.lifestyleStyle || '',
    styleLines: list(facts.lifestyleStyleLines),
    express: facts.lifestyleExpress || '',
    callouts: list(facts.lifestyleCallouts),
    disclaimer: facts.stylingNote || '',
  };
}

export const abs = (style) => ({position: 'absolute', ...style});
export const fit = (textValue = '', size, chars) => (textValue.length <= chars ? size : Math.floor((size * chars) / textValue.length));
export const bold = (size, spacing = 0) => ({fontFamily: 'LsSans, LsExt, sans-serif', fontWeight: 700, fontSize: size, letterSpacing: spacing, textTransform: 'uppercase', lineHeight: 1.02, whiteSpace: 'nowrap'});
export const text = (size) => ({fontFamily: 'LsSans, LsExt, sans-serif', fontWeight: 400, fontSize: size, lineHeight: 1.45});
export const serif = (size) => ({fontFamily: 'LsItalic, serif', fontStyle: 'italic', fontSize: size, lineHeight: 1.05, whiteSpace: 'nowrap'});
export const centred = (width, top) => ({left: 0, width, top, textAlign: 'center', whiteSpace: 'nowrap'});
export const rise = (t, at, distance = 34, length = 24) => {
  const p = progress(t, at, at + length, EASE_OUT);
  return {opacity: p, transform: `translateY(${(1 - p) * distance}px)`};
};
export const settle = (t, from = 1.08, until = 100) => mix(from, 1, progress(t, 0, until, (v) => v));

// The photo at `view` (source point at the box's top left), scaled only.
export function Tile({src, box, view, zoom = 1}) {
  const {x, y, scale} = view;
  return (
    <div style={abs({...box, overflow: 'hidden'})}>
      <Img src={src} style={abs({left: -x * scale, top: -y * scale, width: 1023 * scale, height: 1537 * scale, maxWidth: 'none', objectFit: 'cover', transform: `scale(${zoom})`, transformOrigin: `${x * scale + box.width / 2}px ${y * scale + box.height / 2}px`})} />
    </div>
  );
}

export const Figure = ({src, x, y, scale}) => <Img src={src} style={abs({left: x, top: y, width: 1023 * scale, height: 1537 * scale, maxWidth: 'none', objectFit: 'cover'})} />;
