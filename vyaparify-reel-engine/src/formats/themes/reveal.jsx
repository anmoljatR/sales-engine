import React from 'react';
import {AbsoluteFill} from 'remotion';
import {loadFonts, SANS, SERIF} from '../../templates/shared/flagship/fonts';
import {Region, Whole, abs, fit, wholeWidth} from '../shared';
import {adapt, productName, terms} from '../adapt';

// The two Cinematic Product Reveal designs: warm luxury, Cormorant, arch motif,
// merchant brand colours. v1 leads with a dark macro and a gold-keyed arch; v2
// leads with type on paper and a full-width purchase card.
loadFonts();

const LOOK = {x: 0, y: 0, w: 1023, h: 1260};
const MACRO = {x: 300, y: 360, w: 430, h: 560};
const theme = (brand) => ({paper: brand.colors?.secondary || '#FBF7F2', ink: brand.colors?.primary || '#2B1D12', accent: brand.colors?.accent || '#B8860B'});
const serif = (size, extra = {}) => ({fontFamily: SERIF, fontSize: size, lineHeight: 1.06, ...extra});
const sans = (size, extra = {}) => ({fontFamily: SANS, fontSize: size, lineHeight: 1.45, ...extra});
const caps = (size) => sans(size, {letterSpacing: 8, textTransform: 'uppercase', whiteSpace: 'nowrap'});
const centred = (w, top) => ({left: 0, width: w, top, textAlign: 'center'});
const image = (p) => p.media.images[0]?.url;
const opening = (p) => (p.product.facts?.openingLine || productName(p.product)).split(' ');

function Arch({src, box, region, keyline}) {
  const r = `${box.width / 2}px ${box.width / 2}px 0 0`;
  return (
    <>
      {keyline ? <div style={abs({left: box.left - 18, top: box.top - 18, width: box.width + 36, height: box.height + 18, border: `2px solid ${keyline}`, borderBottom: 'none', borderRadius: `${box.width / 2 + 18}px ${box.width / 2 + 18}px 0 0`})} /> : null}
      <div style={abs({...box, borderRadius: r, overflow: 'hidden'})}>
        <Region src={src} box={{left: 0, top: 0, width: box.width, height: box.height}} region={region} />
      </div>
    </>
  );
}

function Button({label, ink, paper}) {
  return <div style={{display: 'inline-block', background: ink, color: paper, padding: '18px 48px', ...caps(26), fontWeight: 500}}>{label}</div>;
}

function Buy({p, w, top, arch}) {
  const {paper, ink} = theme(p.brand);
  const name = productName(p.product);
  return (
    <div style={abs({...centred(w, top), color: ink})}>
      <div style={serif(fit(name, w * 0.046, 34))}>{name}</div>
      <div style={sans(w * 0.064, {fontWeight: 500, lineHeight: 1.25})}>{p.product.priceLabel}</div>
      <div style={sans(fit(terms(p.product), 23, 70), {marginBottom: arch ? 20 : 24})}>{terms(p.product)}</div>
      <Button label={p.copy?.cta || 'Shop now'} ink={ink} paper={paper} />
    </div>
  );
}

const Shade = () => <AbsoluteFill style={{background: 'linear-gradient(to bottom, rgba(22,10,6,0) 55%, rgba(22,10,6,0.72) 85%)'}} />;

function themed(v2) {
  function Hero(p) {
    const {w, h} = p;
    const {paper, ink, accent} = theme(p.brand);
    const [first, ...rest] = opening(p);
    if (v2) {
      return (
        <AbsoluteFill style={{background: paper, color: ink}}>
          <div style={abs({...centred(w, 56), ...caps(22)})}>{p.brand.businessName}</div>
          <div style={abs({...centred(w, 108), ...serif(fit(first, 154, 9))})}>{first}</div>
          <div style={abs({...centred(w, 262), ...serif(fit(rest.join(' '), 128, 12), {fontStyle: 'italic', color: accent})})}>{rest.join(' ')}</div>
          <Arch src={image(p)} box={{left: (w - wholeWidth(h - 452, w - 220)) / 2, top: 452, width: wholeWidth(h - 452, w - 220), height: h - 452}} region={LOOK} />
        </AbsoluteFill>
      );
    }
    return (
      <AbsoluteFill style={{color: '#FFF9F1'}}>
        <Region src={image(p)} box={{left: 0, top: 0, width: w, height: h}} region={MACRO} />
        <Shade />
        <div style={abs({...centred(w, 56), ...caps(22)})}>{p.brand.businessName}</div>
        <div style={abs({left: 72, right: 72, bottom: 92})}>
          <div style={serif(132, {fontStyle: 'italic'})}>Look closer.</div>
          <div style={sans(32, {marginTop: 14})}>{p.product.features?.[0]}</div>
        </div>
      </AbsoluteFill>
    );
  }

  function Offer(p) {
    const {w, h, top = 0, bottom = 0} = p;
    const {paper, accent, ink} = theme(p.brand);
    if (v2) {
      const cardTop = h - bottom - 420;
      return (
        <AbsoluteFill style={{background: paper}}>
          <Whole src={image(p)} box={{left: 0, top, width: w, height: cardTop - top}} />
          {top ? <div style={abs({...centred(w, top - 70), ...caps(24), color: ink})}>{p.brand.businessName}</div> : null}
          <div style={abs({left: 0, top: cardTop, width: w, height: 3, background: accent})} />
          <Buy p={p} w={w} top={cardTop + 34} />
        </AbsoluteFill>
      );
    }
    const archTop = top + 120;
    const archHeight = h - bottom - 400 - archTop;
    const width = wholeWidth(archHeight, w - 220);
    return (
      <AbsoluteFill style={{background: paper}}>
        <div style={abs({...centred(w, top + 48), ...caps(22), color: ink})}>{p.brand.businessName}</div>
        <Arch src={image(p)} box={{left: (w - width) / 2, top: archTop, width, height: archHeight}} region={LOOK} keyline={accent} />
        <Buy p={p} w={w} top={archTop + archHeight + 34} arch />
      </AbsoluteFill>
    );
  }

  function Split(p) {
    const {w, h, offer} = p;
    const {paper, ink, accent} = theme(p.brand);
    const col = w * (v2 ? 0.52 : 0.46);
    const headline = v2 ? opening(p).join(' ') : 'Look closer.';
    return (
      <AbsoluteFill style={{background: paper, color: ink}}>
        {v2 ? <Region src={image(p)} box={{left: 0, top: 0, width: col, height: h}} region={offer ? LOOK : {x: 100, y: 55, w: 830, h: 800}} /> : <Arch src={image(p)} box={{left: 48, top: 60, width: col - 72, height: h - 60}} region={offer ? LOOK : MACRO} keyline={accent} />}
        <div style={abs({left: col + 36, right: 36, top: 56, ...caps(17)})}>{p.brand.businessName}</div>
        <div style={abs({left: col + 36, right: 36, top: h * 0.2, ...serif(offer ? 54 : 76, {fontStyle: v2 ? 'normal' : 'italic'})})}>{offer ? productName(p.product) : headline}</div>
        {offer ? (
          <>
            <div style={abs({left: col + 36, top: h * 0.46, ...sans(62, {fontWeight: 500})})}>{p.product.priceLabel}</div>
            <div style={abs({left: col + 36, right: 36, top: h * 0.56, ...sans(24)})}>{terms(p.product)}</div>
            <div style={abs({left: col + 36, bottom: 56})}><Button label={p.copy?.cta || 'Shop now'} ink={ink} paper={paper} /></div>
          </>
        ) : (
          <div style={abs({left: col + 36, right: 36, bottom: 56, ...sans(22)})}>{productName(p.product)}</div>
        )}
      </AbsoluteFill>
    );
  }

  function Detail(p) {
    const {w, h, n} = p;
    const {paper, ink, accent} = theme(p.brand);
    const full = (v2 && n === 2) || (!v2 && n === 1);
    if (full) {
      return (
        <AbsoluteFill style={{color: '#FFF9F1'}}>
          <Region src={image(p)} box={{left: 0, top: 0, width: w, height: h}} region={LOOK} />
          <Shade />
          <div style={abs({left: 72, right: 72, bottom: 84, ...serif(86)})}>
            {(p.copy?.headline || p.product.facts?.craftLine || p.product.features?.[2] || '').match(/[^.!?]+[.!?]?/g)?.map((line) => <div key={line}>{line.trim()}</div>)}
          </div>
        </AbsoluteFill>
      );
    }
    const feature = p.product.features?.[v2 ? 0 : 1];
    return (
      <AbsoluteFill style={{background: paper, color: ink}}>
        <div style={abs({...centred(w, 56), ...caps(22)})}>{p.brand.businessName}</div>
        <Arch src={image(p)} box={{left: 130, top: 140, width: w - 260, height: 930}} region={{x: 290, y: 370, w: 420, h: 520}} keyline={accent} />
        <div style={abs({left: 100, right: 100, top: 1116, textAlign: 'center', ...serif(54)})}>{feature}</div>
      </AbsoluteFill>
    );
  }

  return adapt({Hero, Offer, Split, Detail});
}

export const RevealV1 = themed(false);
export const RevealV2 = themed(true);
