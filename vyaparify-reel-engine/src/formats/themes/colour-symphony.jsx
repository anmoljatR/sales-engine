import React from 'react';
import {AbsoluteFill} from 'remotion';
import {loadFonts, SANS, SERIF} from '../../templates/shared/flagship/fonts';
import {Region, abs, fit} from '../shared';
import {adapt} from '../adapt';

// Colour Symphony: the range, one real product per colour, bold colour blocks.
// Tints only colour the backgrounds; photographs are never tinted.
loadFonts();

const TINTS = [['rani pink', 'Rani Pink', '#8E0E49'], ['black', 'Black', '#161313'], ['navy', 'Navy', '#141B4D'], ['orange', 'Orange', '#A93D0C'], ['maroon', 'Maroon', '#5E0F1C']];
const PAPER = '#FBF7F2';
const INK = '#2B1D12';
const VIEW = {x: 90, y: 60, w: 850, h: 1300};
const serif = (size, extra = {}) => ({fontFamily: SERIF, fontSize: size, lineHeight: 1.05, ...extra});
const sans = (size, extra = {}) => ({fontFamily: SANS, fontSize: size, lineHeight: 1.45, ...extra});
const caps = (size) => sans(size, {letterSpacing: 7, textTransform: 'uppercase', whiteSpace: 'nowrap'});
const centred = (w, top) => ({left: 0, width: w, top, textAlign: 'center'});

function items(p) {
  return [{name: p.product.name, colour: p.product.facts?.colourName, imageUrl: p.media.images[0]?.url, priceLabel: p.product.priceLabel}, ...(p.collection || [])].slice(0, 5).map((item) => {
    const hit = TINTS.find(([key]) => (item.colour || item.name).toLowerCase().includes(key));
    return {...item, word: hit ? hit[1] : item.name.split(' ')[0], tint: hit ? hit[2] : INK};
  });
}
const title = (p) => (p.copy?.headline && p.copy.headline !== p.product.name ? p.copy.headline : 'Find your colour.');

function Slats({p, box}) {
  const list = items(p);
  return list.map((item, i) => <Region key={item.imageUrl} src={item.imageUrl} box={{left: box.left + (box.width / list.length) * i, top: box.top, width: box.width / list.length - 6, height: box.height}} region={{x: 250, y: 60, w: 520, h: 1300}} />);
}

function Tiles({p, box, columns}) {
  const list = items(p);
  const rows = Math.ceil(list.length / columns);
  const gap = 22;
  const width = (box.width - gap * (columns - 1)) / columns;
  const height = (box.height - gap * (rows - 1)) / rows;
  return list.map((item, i) => {
    const row = Math.floor(i / columns);
    const inRow = Math.min(columns, list.length - row * columns);
    const left = box.left + (box.width - inRow * width - (inRow - 1) * gap) / 2 + (i % columns) * (width + gap);
    const top = box.top + row * (height + gap);
    return (
      <React.Fragment key={item.imageUrl}>
        <Region src={item.imageUrl} box={{left, top, width, height: height - 76}} region={{x: 180, y: 60, w: 660, h: 1000}} />
        <div style={abs({left, top: top + height - 76, width, height: 8, background: item.tint})} />
        <div style={abs({left, top: top + height - 62, width, textAlign: 'center', color: INK})}>
          <div style={{...caps(19), letterSpacing: 3, fontWeight: 500}}>{item.word}</div>
          <div style={sans(21)}>{item.priceLabel}</div>
        </div>
      </React.Fragment>
    );
  });
}

const Button = ({label}) => <div style={{display: 'inline-block', background: INK, color: PAPER, padding: '18px 30px', ...caps(21), fontWeight: 500}}>{label}</div>;
const NOTE = 'Each piece is sold separately. Check its page for sizes and size pricing.';

function Hero(p) {
  const {w, h} = p;
  return (
    <AbsoluteFill style={{background: PAPER, color: INK}}>
      <Slats p={p} box={{left: 0, top: 0, width: w + 6, height: h - 300}} />
      <div style={abs({...centred(w, h - 250), ...serif(fit(title(p), 110, 17))})}>{title(p)}</div>
      <div style={abs({...centred(w, h - 92), ...caps(21)})}>{p.brand.businessName}</div>
    </AbsoluteFill>
  );
}

function Offer(p) {
  const {w, h, top = 0, bottom = 0} = p;
  const gridTop = top + 190;
  return (
    <AbsoluteFill style={{background: PAPER, color: INK}}>
      <div style={abs({...centred(w, top + 46), ...caps(21)})}>{p.brand.businessName}</div>
      <div style={abs({...centred(w, top + 84), ...serif(fit(title(p), w * 0.074, 17))})}>{title(p)}</div>
      <Tiles p={p} columns={3} box={{left: 60, top: gridTop, width: w - 120, height: h - bottom - 170 - gridTop}} />
      <div style={abs(centred(w, h - bottom - 140))}>
        <Button label={p.copy?.cta || 'Shop the colours'} />
        <div style={sans(19, {marginTop: 14})}>{NOTE}</div>
      </div>
    </AbsoluteFill>
  );
}

function Split(p) {
  const {w, h, offer} = p;
  const col = w * 0.55;
  return (
    <AbsoluteFill style={{background: PAPER, color: INK}}>
      <Slats p={p} box={{left: 0, top: 0, width: col, height: h}} />
      <div style={abs({left: col + 28, right: 28, top: 52, ...caps(15), letterSpacing: 4})}>{p.brand.businessName}</div>
      <div style={abs({left: col + 28, right: 28, top: h * 0.16, ...serif(offer ? 68 : 74)})}>{title(p)}</div>
      {offer ? (
        <>
          <div style={abs({left: col + 28, right: 20, top: h * 0.42})}>
            {items(p).map((item) => (
              <div key={item.imageUrl} style={{display: 'flex', justifyContent: 'space-between', borderLeft: `10px solid ${item.tint}`, paddingLeft: 14, marginBottom: 16, ...sans(23)}}>
                <span>{item.word}</span>
                <span style={{fontSize: 20}}>{item.priceLabel}</span>
              </div>
            ))}
          </div>
          <div style={abs({left: col + 28, bottom: 50})}><Button label={p.copy?.cta || 'Shop the colours'} /></div>
        </>
      ) : null}
    </AbsoluteFill>
  );
}

function Detail(p) {
  const {w, h, n} = p;
  const item = items(p)[n - 1];
  return (
    <AbsoluteFill style={{background: item.tint, color: '#FFF9F1'}}>
      <Region src={item.imageUrl} box={{left: 0, top: 0, width: w, height: 990}} region={VIEW} />
      <div style={abs({...centred(w, 1014), ...serif(150, {fontStyle: 'italic'})})}>{item.word}</div>
      <div style={abs({left: 60, right: 60, top: 1186, textAlign: 'center', ...sans(24)})}>{item.name}</div>
      <div style={abs({...centred(w, 1260), ...sans(36, {fontWeight: 500})})}>{item.priceLabel}</div>
    </AbsoluteFill>
  );
}

export default adapt({Hero, Offer, Split, Detail});
