import React from 'react';
import {AbsoluteFill} from 'remotion';
import {SANS} from '../../templates/shared/flagship/fonts';
import {content} from '../../templates/luxury-editorial/Scene';
import {Region, Standing, Whole, abs, fit} from '../shared';
import {adapt, productName, terms} from '../adapt';

// Luxury Fashion Editorial: high-contrast Didone, stone and ivory, type layered
// behind the model, italic underlined CTA.
const IVORY = '#F3EEE6';
const INK = '#1B1210';
const didone = (size, extra = {}) => ({fontFamily: 'Didone, serif', fontOpticalSizing: 'auto', fontSize: size, lineHeight: 1, ...extra});
const caps = (size, spacing = 9) => ({fontFamily: SANS, fontSize: size, letterSpacing: spacing, textTransform: 'uppercase', whiteSpace: 'nowrap', fontWeight: 500});
const centred = (w, top) => ({left: 0, width: w, top, textAlign: 'center', whiteSpace: 'nowrap'});
const LOOK = {x: 100, y: 60, w: 830, h: 1280};

function Hero(p) {
  const {w, h} = p;
  const c = content(p);
  const u = h / 1350;
  const fw = 800 * u;
  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg, #8C7868, #A8957F 50%, #7E6A5A)', color: '#FBF7F0'}}>
      <div style={abs({...centred(w, 64 * u), ...caps(26 * u, 10)})}>{c.brand}</div>
      <div style={abs({...centred(w, 130 * u), ...didone(fit(c.opening[0], 232 * u, 9), {letterSpacing: -6})})}>{c.opening[0]}</div>
      <div style={abs({...centred(w, 342 * u), ...didone(fit(c.opening[1], 162 * u, 11), {fontStyle: 'italic'})})}>{c.opening[1]}</div>
      <Standing src={c.cutout} box={{left: (w - fw) / 2, top: 400 * u, width: fw, height: h - 400 * u}} />
    </AbsoluteFill>
  );
}

function Offer(p) {
  const {w, h, top = 56, bottom = 0} = p;
  const c = content(p);
  const photoTop = top + 372;
  return (
    <AbsoluteFill style={{background: IVORY, color: INK}}>
      <div style={abs({...centred(w, top), ...caps(24, 10)})}>{c.brand}</div>
      <div style={abs({...centred(w, top + 44), ...didone(fit(c.colour, w * 0.16, 9), {fontStyle: 'italic'})})}>{c.colour}</div>
      <div style={abs({...centred(w, top + 232), ...didone(50)})}>
        {c.price}
        <span style={{display: 'inline-block', width: 56}}>|</span>
        <span style={{fontStyle: 'italic', borderBottom: `2px solid ${INK}`}}>{c.cta}</span>
      </div>
      <div style={abs({...centred(w, top + 316), fontFamily: SANS, fontSize: fit(c.terms, 23, 70)})}>{c.terms}</div>
      <Whole src={c.hero} box={{left: 0, top: photoTop, width: w, height: h - bottom - photoTop}} />
    </AbsoluteFill>
  );
}

function Split(p) {
  const {w, h, offer} = p;
  const c = content(p);
  const col = w * (offer ? 0.46 : 0.5);
  return (
    <AbsoluteFill style={{background: IVORY, color: INK}}>
      <div style={abs({left: 52, top: 56, ...caps(18, 6)})}>{c.brand}</div>
      <div style={abs({left: 52, top: h * 0.18, width: col - 70, ...didone(offer ? 82 : 76, {fontStyle: 'italic', lineHeight: 1.02})})}>{offer ? c.colour : c.opening.join(' ')}</div>
      {offer ? (
        <>
          <div style={abs({left: 52, top: h * 0.52, ...didone(62)})}>{c.price}</div>
          <div style={abs({left: 52, top: h * 0.62, width: col - 90, fontFamily: SANS, fontSize: 24, lineHeight: 1.6})}>{c.terms}</div>
          <div style={abs({left: 52, top: h - 130, ...didone(46, {fontStyle: 'italic', borderBottom: `2px solid ${INK}`, whiteSpace: 'nowrap'})})}>{c.cta}</div>
        </>
      ) : (
        <div style={abs({left: 52, top: h - 100, ...didone(30)})}>{productName(p.product)}</div>
      )}
      <Region src={c.hero} box={{left: col, top: 0, width: w - col, height: h}} region={offer ? LOOK : {x: 100, y: 55, w: 830, h: 820}} />
    </AbsoluteFill>
  );
}

function Detail(p) {
  const {w, h, n} = p;
  const c = content(p);
  if (n === 1) {
    return (
      <AbsoluteFill style={{background: IVORY, color: INK}}>
        <Region src={c.hero} box={{left: 230, top: 0, width: w - 230, height: 900}} region={{x: 300, y: 585, w: 480, h: 660}} />
        <div style={abs({left: 56, top: 300, width: 340, height: 420, background: IVORY})} />
        <Region src={c.hero} box={{left: 68, top: 312, width: 316, height: 396}} region={{x: 322, y: 425, w: 236, h: 296}} />
        <div style={abs({left: 56, top: 736, ...didone(36, {fontStyle: 'italic', lineHeight: 1.2})})}>{c.caption.map((l) => <div key={l}>{l}</div>)}</div>
        <div style={abs({left: 56, top: 930, ...didone(fit(c.craft[0], 146, 10), {whiteSpace: 'nowrap'})})}>{c.craft[0]}</div>
        <div style={abs({left: 200, top: 1066, ...didone(fit(c.craft[1], 146, 11), {fontStyle: 'italic', whiteSpace: 'nowrap'})})}>{c.craft[1]}</div>
        <div style={abs({left: 58, top: 1252, ...didone(30)})}>{c.craftLine}</div>
      </AbsoluteFill>
    );
  }
  const [first, ...rest] = c.colour.split(' ');
  return (
    <AbsoluteFill style={{background: IVORY, color: INK}}>
      <div style={abs({left: 60, top: 50, ...didone(fit(first, 390, 4), {letterSpacing: -10, whiteSpace: 'nowrap'})})}>{first.toUpperCase()}</div>
      <div style={abs({left: 76, top: 392, ...didone(fit(rest.join(' '), 220, 4), {fontStyle: 'italic'})})}>{rest.join(' ')}</div>
      <Standing src={c.cutout} box={{left: 290, top: 230, width: 746, height: h - 230}} />
      <div style={abs({left: 72, top: 760, ...didone(36, {lineHeight: 1.6})})}>{c.features.map((l) => <div key={l}>{l}</div>)}</div>
    </AbsoluteFill>
  );
}

export default adapt({Hero, Offer, Split, Detail});
