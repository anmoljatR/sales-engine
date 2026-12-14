import React, {createContext, useContext} from 'react';
import {AbsoluteFill, Img} from 'remotion';
import {loadFonts, SANS} from '../shared/flagship/fonts';
import {EASE_OUT, mix, progress} from '../shared/flagship/type';
import {Mask, useTimeline} from '../shared/flagship/system';

// Crafted to Perfection: four approved, photography-led pages. Each page takes a
// local frame `t` on a 450-frame (15 s) timeline and settles on its approved layout.
// Every picture is a uniform scale or crop of the merchant's own photograph.

loadFonts();

const PAPER = '#E9E6E2';
const NIGHT = '#170B0F';
const INK = '#141112';
const SRC_W = 1023;
const SRC_H = 1537;
const SETTLED = 100000;

// Crop positions art-directed for the pilot photograph, in 1023 x 1537 coordinates.
const DEFAULT_FRAMING = {
  opening: {x: 318, y: 372, scale: 2.3},
  print: {x: 188, y: 528, scale: 2.3},
  finish: {x: 362, y: 772, scale: 2.35},
  finishInset: {x: 318, y: 418, scale: 2.1},
};

const Context = createContext(null);
const useContent = () => useContext(Context);

const abs = (style) => ({position: 'absolute', ...style});
const caps = (size, spacing = 6, weight = 500) => ({fontFamily: SANS, fontSize: size, fontWeight: weight, letterSpacing: spacing, textTransform: 'uppercase', whiteSpace: 'nowrap'});
const body = (size = 30) => ({fontFamily: SANS, fontSize: size, lineHeight: 1.5});
const fit = (text, size, chars) => (text.length <= chars ? size : Math.floor((size * chars) / text.length));
const rise = (t, at, distance = 30, length = 24) => {
  const p = progress(t, at, at + length, EASE_OUT);
  return {opacity: p, transform: `translateY(${(1 - p) * distance}px)`};
};
// A slow push that ends at exactly 1, so the settled crop is the approved one.
const settle = (t, from = 1.08, until = 96) => mix(from, 1, progress(t, 0, until, (v) => v));

function Crop({box, crop, zoom = 1}) {
  const {hero} = useContent();
  const {x, y, scale} = crop;
  return (
    <div style={abs({...box, overflow: 'hidden'})}>
      <Img
        src={hero}
        style={abs({
          left: -x * scale,
          top: -y * scale,
          width: SRC_W * scale,
          height: SRC_H * scale,
          maxWidth: 'none',
          objectFit: 'cover',
          transform: `scale(${zoom})`,
          transformOrigin: `${x * scale + box.width / 2}px ${y * scale + box.height / 2}px`,
        })}
      />
    </div>
  );
}

function Lines({lines, t, at}) {
  return lines.map((line, i) => (
    <div key={i} style={rise(t, at + i * 7)}>
      {line}
    </div>
  ));
}

function Details({t = SETTLED}) {
  const c = useContent();
  const size = fit([...c.details].sort((a, b) => b.length - a.length)[0] || '', 62, 8);
  return (
    <AbsoluteFill style={{background: PAPER, color: INK}}>
      <div style={abs({left: 0, top: 0, width: 540, height: 1920, overflow: 'hidden'})}>
        <Img src={c.cutout} style={abs({left: -70, top: 798 + 70 * (1 - progress(t, -20, 80, EASE_OUT)), width: SRC_W * 0.73, height: SRC_H * 0.73, maxWidth: 'none', objectFit: 'cover'})} />
      </div>
      <Crop box={{left: 540, top: 0, width: 540, height: 1920}} crop={c.framing.opening} zoom={settle(t)} />
      <div style={abs({left: 64, top: 262, ...caps(size, 5), lineHeight: 1.3})}>
        <Lines lines={c.details} t={t} at={-10} />
      </div>
      <div style={abs({left: 66, top: 540, width: 70 * progress(t, 20, 44, EASE_OUT), height: 3, background: INK})} />
      <div style={abs({left: 66, top: 570, ...caps(19, 4), ...rise(t, 28, 12)})}>{c.brand}</div>
    </AbsoluteFill>
  );
}

function Print({t = SETTLED}) {
  const c = useContent();
  return (
    <AbsoluteFill style={{background: PAPER, color: INK}}>
      <Crop box={{left: 0, top: 0, width: 920, height: 1290}} crop={c.framing.print} zoom={settle(t)} />
      <div style={abs({left: 1000, top: 250, transform: 'rotate(90deg)', transformOrigin: 'left top', opacity: progress(t, 16, 36), ...caps(24, 10)})}>{c.brand}</div>
      <div style={abs({left: 72, top: 1345, ...caps(fit(c.printTitle, 70, 10), 8), ...rise(t, 10)})}>{c.printTitle}</div>
      <div style={abs({left: 74, top: 1452, width: 470, ...body(30), ...rise(t, 20)})}>{c.printLine}</div>
      <AbsoluteFill style={rise(t, 14, 70, 30)}>
        <div style={abs({left: 690, top: 1030, width: 334, height: 494, background: PAPER})} />
        <Crop box={{left: 704, top: 1044, width: 306, height: 466}} crop={{x: 60, y: 20, scale: 0.32}} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function Finishing({t = SETTLED}) {
  const c = useContent();
  return (
    <AbsoluteFill style={{background: NIGHT, color: '#F1ECE8'}}>
      <Crop box={{left: 400, top: 0, width: 680, height: 1500}} crop={c.framing.finish} zoom={settle(t)} />
      <div style={abs({left: 64, top: 262, ...caps(fit(c.finishTitle[c.finishTitle.length - 1] || '', 52, 10), 5), lineHeight: 1.36})}>
        <Lines lines={c.finishTitle} t={t} at={6} />
      </div>
      <AbsoluteFill style={rise(t, 16, 60, 30)}>
        <div style={abs({left: 64, top: 640, width: 436, height: 436, background: NIGHT})} />
        <Crop box={{left: 78, top: 654, width: 408, height: 408}} crop={c.framing.finishInset} zoom={settle(t, 1.05)} />
      </AbsoluteFill>
      <div style={abs({left: 78, top: 1118, width: 290, ...body(30), ...rise(t, 30)})}>{c.finishLine}</div>
      <div style={abs({left: 78, top: 1440, ...caps(19, 4), opacity: 0.7 * progress(t, 36, 56)})}>{c.brand}</div>
    </AbsoluteFill>
  );
}

function Complete({t = SETTLED}) {
  const c = useContent();
  return (
    <AbsoluteFill style={{background: PAPER, color: INK}}>
      <Crop box={{left: 150, top: 0, width: 930, height: 1225}} crop={{x: 40, y: 45, scale: 0.95}} zoom={settle(t, 1.05, 100)} />
      <div style={abs({left: 96, top: 250, transform: 'rotate(90deg)', transformOrigin: 'left top', opacity: progress(t, 16, 36), ...caps(24, 10)})}>{c.brand}</div>
      <div style={abs({left: 72, top: 1262, ...caps(fit(c.completeTitle, 50, 22), 4), ...rise(t, 8)})}>{c.completeTitle}</div>
      <div style={abs({left: 72, top: 1337, width: 936 * progress(t, 18, 50, EASE_OUT), height: 1.5, background: INK})} />
      <div style={abs({left: 72, top: 1352, ...body(fit(c.name, 28, 40)), ...rise(t, 24, 18)})}>{c.name}</div>
      <div style={abs({left: 72, top: 1392, fontFamily: SANS, fontWeight: 500, fontSize: 56, lineHeight: 1.1, ...rise(t, 30, 18)})}>{c.price}</div>
      <div style={abs({left: 72, top: 1462, ...body(24), ...rise(t, 40, 12)})}>{c.terms}</div>
      <div style={abs({right: 72, top: 1372, ...caps(fit(c.cta, 27, 16), 5), padding: '20px 0 15px', ...rise(t, 36, 18)})}>
        {c.cta}
        <div style={abs({left: 0, bottom: 0, height: 3, width: `${100 * progress(t, 46, 72, EASE_OUT)}%`, background: INK})} />
      </div>
    </AbsoluteFill>
  );
}

const PAGES = [
  {Page: Details, at: 0},
  {Page: Print, at: 108, from: 'right'},
  {Page: Finishing, at: 216, from: 'bottom'},
  {Page: Complete, at: 324, from: 'left'},
];
const TURN = 20;

function Reel() {
  const t = useTimeline();
  return (
    <AbsoluteFill style={{background: PAPER}}>
      {PAGES.map(({Page, at, from}, i) => {
        const next = PAGES[i + 1];
        if (t < at || (next && t >= next.at + TURN)) return null;
        const page = <Page t={t - at} />;
        if (!from) return <React.Fragment key={at}>{page}</React.Fragment>;
        const p = progress(t, at, at + TURN);
        return (
          <Mask key={at} p={p} from={from}>
            {page}
          </Mask>
        );
      })}
    </AbsoluteFill>
  );
}

const list = (value) => (value || '').split('|').map((v) => v.trim()).filter(Boolean);

export function content({brand, product, media, copy = {}}) {
  const facts = product.facts || {};
  const custom = copy.headline && copy.headline !== product.name ? [copy.headline] : null;
  return {
    hero: media.images[0]?.url,
    cutout: media.cutout?.url,
    framing: {...DEFAULT_FRAMING, ...(product.framing || {})},
    brand: brand.businessName,
    details: custom || list(facts.detailsHeadline),
    printTitle: facts.printTitle || '',
    printLine: facts.printLine || '',
    finishTitle: list(facts.finishTitle),
    finishLine: facts.finishLine || '',
    completeTitle: facts.completeTitle || '',
    name: facts.shortName || product.name,
    price: product.priceLabel,
    cta: copy.cta || 'Shop now',
    terms: [facts.xlShort || facts.xlPricing, facts.dispatchShort || facts.dispatch].filter(Boolean).join(' · '),
  };
}

export default function CraftedPerfection(props) {
  return (
    <Context.Provider value={content(props)}>
      <Reel />
    </Context.Provider>
  );
}
