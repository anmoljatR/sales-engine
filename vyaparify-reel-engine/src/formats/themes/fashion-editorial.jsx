import React from 'react';
import {AbsoluteFill} from 'remotion';
import {loadFonts, SANS, SERIF} from '../../templates/shared/flagship/fonts';
import {Region, abs, fit, wholeWidth} from '../shared';
import {adapt, productName, terms} from '../adapt';

// Fashion Editorial: print magazine. White stock, black type, hairline rules,
// masthead, keylined plates, outlined CTA. No colour accents.
loadFonts();

const STOCK = '#F6F4F0';
const INK = '#141210';
const LOOK = {x: 100, y: 60, w: 830, h: 1280};
const serif = (size, extra = {}) => ({fontFamily: SERIF, fontSize: size, lineHeight: 1.06, ...extra});
const sans = (size, extra = {}) => ({fontFamily: SANS, fontSize: size, lineHeight: 1.5, ...extra});
const caps = (size, spacing = 5) => sans(size, {letterSpacing: spacing, textTransform: 'uppercase', whiteSpace: 'nowrap'});
const image = (p) => p.media.images[0]?.url;
const colourWords = (p) => (p.product.facts?.colourName || productName(p.product)).split(' ').slice(0, 2);
const masthead = (p) => colourWords(p)[0];
const title = (p) => p.product.facts?.editionTitle || 'The Edit';
const standfirst = (p) => (p.product.description || '').split(/(?<=\.)\s+/)[0];
const page = (children) => <AbsoluteFill style={{background: STOCK, color: INK}}>{children}</AbsoluteFill>;

function Plate({src, box, region}) {
  return (
    <>
      <div style={abs({left: box.left - 12, top: box.top - 12, width: box.width + 24, height: box.height + 24, border: `1.5px solid ${INK}`})} />
      <Region src={src} box={box} region={region} />
    </>
  );
}

function Rule({p, w, top}) {
  return (
    <div style={abs({left: 60, width: w - 120, top, display: 'flex', justifyContent: 'space-between', borderTop: `2px solid ${INK}`, borderBottom: `2px solid ${INK}`, padding: '8px 0', ...caps(18)})}>
      <span>{p.brand.businessName}</span>
      <span>{p.product.facts?.studio}</span>
    </div>
  );
}

const Outline = ({label}) => <div style={{display: 'inline-block', border: `3px solid ${INK}`, padding: '14px 44px', ...caps(24, 6), fontWeight: 500}}>{label}</div>;

function Hero(p) {
  const {w, h} = p;
  return page(
    <>
      <Rule p={p} w={w} top={46} />
      <div style={abs({left: 0, width: w, top: 100, textAlign: 'center', ...serif(fit(masthead(p), 340, 4), {lineHeight: 1})})}>{masthead(p)}</div>
      <div style={abs({left: 0, width: w, top: 450, textAlign: 'center', ...serif(60, {fontStyle: 'italic'})})}>{title(p)}</div>
      <Region src={image(p)} box={{left: 70, top: 540, width: w - 140, height: h - 540}} region={{x: 0, y: 55, w: 1023, h: 700}} />
    </>,
  );
}

function Offer(p) {
  const {w, h, top = 0, bottom = 0} = p;
  const plateTop = top + 130;
  const plateHeight = h - bottom - 340 - plateTop;
  const width = wholeWidth(plateHeight, w - 200);
  const name = productName(p.product);
  return page(
    <>
      <Rule p={p} w={w} top={top + 40} />
      <Plate src={image(p)} box={{left: (w - width) / 2, top: plateTop, width, height: plateHeight}} region={{x: 0, y: 25, w: 1023, h: 1250}} />
      <div style={abs({left: 0, width: w, top: plateTop + plateHeight + 34, textAlign: 'center'})}>
        <div style={serif(fit(name, w * 0.044, 34))}>{name}</div>
        <div style={sans(56, {fontWeight: 500, lineHeight: 1.3})}>{p.product.priceLabel}</div>
        <div style={sans(fit(terms(p.product), 22, 70), {marginBottom: 18})}>{terms(p.product)}</div>
        <Outline label={p.copy?.cta || 'Shop the story'} />
      </div>
    </>,
  );
}

function Split(p) {
  const {w, h, offer} = p;
  const col = w * 0.48;
  return page(
    <>
      <Region src={image(p)} box={{left: 0, top: 0, width: col, height: h}} region={offer ? LOOK : {x: 150, y: 55, w: 720, h: 900}} />
      <div style={abs({left: col + 40, right: 40, top: 52, borderBottom: `2px solid ${INK}`, paddingBottom: 10, ...caps(17)})}>{p.brand.businessName}</div>
      <div style={abs({left: col + 40, right: 40, top: h * 0.19, ...serif(offer ? 130 : 120, {lineHeight: 0.98})})}>{colourWords(p).map((word) => <div key={word}>{word}</div>)}</div>
      {offer ? (
        <>
          <div style={abs({left: col + 40, top: h * 0.52, ...sans(58, {fontWeight: 500})})}>{p.product.priceLabel}</div>
          <div style={abs({left: col + 40, right: 40, top: h * 0.61, ...sans(23)})}>{terms(p.product)}</div>
          <div style={abs({left: col + 40, bottom: 56})}><Outline label={p.copy?.cta || 'Shop the story'} /></div>
        </>
      ) : (
        <div style={abs({left: col + 40, bottom: 56, ...serif(42, {fontStyle: 'italic'})})}>{title(p)}</div>
      )}
    </>,
  );
}

function Detail(p) {
  const {w, h, n} = p;
  if (n === 1) {
    return page(
      <>
        <Region src={image(p)} box={{left: 0, top: 0, width: 620, height: h}} region={{x: 200, y: 330, w: 560, h: 1150}} />
        <div style={abs({left: 670, width: 350, top: 90})}>
          <div style={{...caps(19), borderBottom: `2px solid ${INK}`, paddingBottom: 12}}>The piece</div>
          <div style={serif(100, {marginTop: 36, lineHeight: 0.98})}>{colourWords(p).map((word) => <div key={word}>{word}</div>)}</div>
          <div style={sans(31, {marginTop: 40})}>{standfirst(p)}</div>
          <div style={{height: 2, background: INK, margin: '36px 0'}} />
          <div style={serif(38, {fontStyle: 'italic', lineHeight: 1.3})}>{p.product.facts?.styling}</div>
        </div>
      </>,
    );
  }
  return page(
    <>
      <Plate src={image(p)} box={{left: 110, top: 90, width: w - 220, height: 900}} region={{x: 180, y: 60, w: 640, h: 690}} />
      <div style={abs({left: 100, right: 100, top: 1050, textAlign: 'center', ...serif(54, {fontStyle: 'italic', lineHeight: 1.2})})}>&ldquo;{p.product.facts?.quote || standfirst(p)}&rdquo;</div>
      <div style={abs({left: 0, width: w, top: 1240, textAlign: 'center', ...caps(19)})}>{p.brand.businessName}</div>
    </>,
  );
}

export default adapt({Hero, Offer, Split, Detail});
