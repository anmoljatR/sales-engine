import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FramedCamera} from '../shared/flagship/FramedCamera';
import {loadFonts, SANS, SERIF} from '../shared/flagship/fonts';
import {EASE_OUT, RiseLine, mix, mixObject, progress} from '../shared/flagship/type';
import {COLUMN, Cta, PriceBlock, Wordmark, caps, useTheme, useTimeline} from '../shared/flagship/system';
import {SAFE} from '../shared/tokens';

loadFonts();

// Zoom stays at or below 1.45 so the photograph is not enlarged enough to soften.
const OPEN = {x: 70, y: 700, width: 940, height: 1220, topRadius: 470};
const CLOSED = {x: 150, y: 830, width: 780, height: 1220, topRadius: 390};
const FULL = {x: 0, y: 0, width: 1080, height: 1920, topRadius: 0};
const CARD = {x: 0, y: 0, width: 1080, height: 965, topRadius: 0};

export default function FlagshipRevealV2({brand, product, media, copy = {}}) {
  const t = useTimeline();
  const {paper, ink, accent} = useTheme(brand);
  const src = media.images[0]?.url;
  const facts = product.facts || {};

  const toFull = progress(t, 88, 146);
  const toCard = progress(t, 246, 296);
  const arch = mixObject(CLOSED, OPEN, progress(t, 0, 40, EASE_OUT));
  const window = mixObject(mixObject(arch, FULL, toFull), CARD, toCard);

  let camera = mixObject({x: 0.43, y: 0.37, zoom: 1.45}, {x: 0.51, y: 0.47, zoom: 1.4}, progress(t, 0, 92, (v) => v));
  camera = mixObject(camera, {x: 0.47, y: 0.5, zoom: 1.0}, toFull);
  camera = mixObject(camera, {x: 0.47, y: 0.5, zoom: 1.05}, progress(t, 146, 246, (v) => v));
  camera = mixObject(camera, {x: 0.47, y: 0.3, zoom: 1.0}, toCard);
  camera = mixObject(camera, {x: 0.47, y: 0.33, zoom: 1.07}, progress(t, 296, 450, (v) => v));

  const lines = (copy.headline || product.name).match(/[^.!?]+[.!?]?/g).map((s) => s.trim()).filter(Boolean);
  const shade = progress(t, 120, 150) * (1 - toCard);
  const rule = progress(t, 280, 340, EASE_OUT);
  // Opening line is merchant-approved copy; the fallback is the product's own first words.
  const [first, ...rest] = (facts.openingLine || product.name.split(' ').slice(0, 2).join(' ')).split(' ');
  const second = rest.join(' ');

  return (
    <AbsoluteFill style={{background: paper, color: ink}}>
      <FramedCamera src={src} frame={window} camera={camera}>
        <AbsoluteFill style={{background: 'linear-gradient(to bottom, rgba(22,10,6,0) 64%, rgba(22,10,6,0.62) 80%, rgba(22,10,6,0.7) 100%)', opacity: shade}} />
      </FramedCamera>

      {/* 1. Opening: type sits on paper, so nothing covers or darkens the shirt. */}
      <div style={{...COLUMN, top: SAFE.top}}>
        <Wordmark name={brand.businessName} style={{opacity: 1 - progress(t, 80, 96)}} />
        <div style={{marginTop: 46, textAlign: 'center', fontFamily: SERIF, lineHeight: 0.98}}>
          <RiseLine t={t} at={-16} out={84}>
            <div style={{fontSize: 172}}>{first}</div>
          </RiseLine>
          <RiseLine t={t} at={6} out={88}>
            <div style={{fontSize: 142, fontStyle: 'italic', color: accent}}>{second}</div>
          </RiseLine>
        </div>
      </div>

      {/* 2. The full look */}
      <div style={{...COLUMN, bottom: SAFE.bottom + 20, color: '#FFF9F1', textShadow: '0 2px 24px rgba(20,8,4,0.55)'}}>
        {lines.map((line, i) => (
          <RiseLine key={line} t={t} at={150 + i * 15} out={236 + i * 3}>
            <div style={{fontFamily: SERIF, fontStyle: i === lines.length - 1 ? 'italic' : 'normal', fontSize: lines.length > 1 ? 116 : 88, lineHeight: 1.03}}>{line}</div>
          </RiseLine>
        ))}
      </div>

      {/* 3. Purchase card */}
      <div style={{position: 'absolute', left: 0, top: CARD.height, height: 3, width: 1080 * rule, background: accent}} />
      <div style={{...COLUMN, left: 50, right: 50, top: CARD.height + 30, textAlign: 'center'}}>
        <RiseLine t={t} at={268}>
          <div style={{fontFamily: SERIF, fontSize: 49, lineHeight: 1.1}}>{product.name}</div>
        </RiseLine>
        <RiseLine t={t} at={280} style={{marginTop: 10}}>
          <PriceBlock product={product} size={82} />
        </RiseLine>
      </div>
      <div style={{...COLUMN, top: 1345, textAlign: 'center'}}>
        <Cta t={t} at={306} sweepAt={385} label={copy.cta || 'Shop now'} background={ink} color={paper} />
      </div>
      <div style={{...COLUMN, top: 1530, textAlign: 'center', opacity: progress(t, 336, 370)}}>
        <div style={{width: mix(0, 120, rule), height: 1.5, background: accent, margin: '0 auto 30px'}} />
        <Wordmark name={brand.businessName} />
        {facts.studio ? <div style={{...caps(22, 6), marginTop: 16, fontFamily: SANS, opacity: 0.75}}>{facts.studio}</div> : null}
      </div>
    </AbsoluteFill>
  );
}
