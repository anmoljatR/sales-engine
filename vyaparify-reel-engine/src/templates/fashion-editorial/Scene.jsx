import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FramedCamera} from '../shared/flagship/FramedCamera';
import {loadFonts, SANS, SERIF} from '../shared/flagship/fonts';
import {EASE_OUT, RiseLine, mix, mixObject, progress} from '../shared/flagship/type';
import {COLUMN, Cta, Mask, Plate, PriceBlock, caps, useTimeline} from '../shared/flagship/system';
import {SAFE} from '../shared/tokens';

loadFonts();

// Print-magazine system: white stock, black type, hairline rules. No gold, no arches.
const STOCK = '#F6F4F0';
const INK = '#141210';

export default function FashionEditorial({brand, product, media, copy = {}}) {
  const t = useTimeline();
  const src = media.images[0]?.url;
  const facts = product.facts || {};
  const custom = copy.headline && copy.headline !== product.name ? copy.headline : null;
  const title = (custom || facts.editionTitle || 'The Edit').replace(/[.!?]$/, '');
  const words = (facts.colourName || product.name).split(' ');
  const masthead = words[0];
  const standfirst = (product.description || '').split(/(?<=\.)\s+/)[0];
  const quote = facts.quote || standfirst;
  const drift = (a, b, from, to) => mixObject(a, b, progress(t, from, to, (v) => v));

  return (
    <AbsoluteFill style={{background: STOCK, color: INK}}>
      {/* 1. Cover */}
      {t < 115 ? (
        <AbsoluteFill>
          <div style={{...COLUMN, top: SAFE.top - 20, display: 'flex', justifyContent: 'space-between', borderTop: `2px solid ${INK}`, borderBottom: `2px solid ${INK}`, padding: '12px 0', ...caps(22, 5)}}>
            <span>{brand.businessName}</span>
            <span>{facts.studio}</span>
          </div>
          <div style={{position: 'absolute', left: 0, width: 1080, top: 300, textAlign: 'center', fontFamily: SERIF, fontSize: 420, lineHeight: 1, letterSpacing: -6}}>
            <RiseLine t={t} at={-20}>{masthead}</RiseLine>
          </div>
          <FramedCamera src={src} frame={{x: 80, y: 880, width: 920, height: 1040}} camera={drift({x: 0.46, y: 0.3, zoom: 1.08}, {x: 0.46, y: 0.34, zoom: 1.0}, 0, 100)} />
          <div style={{...COLUMN, top: 752, textAlign: 'center'}}>
            <RiseLine t={t} at={-8}>
              <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 70, lineHeight: 1.05}}>{title}</div>
            </RiseLine>
          </div>
        </AbsoluteFill>
      ) : null}

      {/* 2. Spread: photo column and text column */}
      {t >= 90 && t < 225 ? (
        <Mask p={progress(t, 90, 112)} from="right" style={{background: STOCK}}>
          <FramedCamera src={src} frame={{x: 0, y: 0, width: 590, height: 1920}} camera={drift({x: 0.44, y: 0.42, zoom: 1.0}, {x: 0.5, y: 0.45, zoom: 1.08}, 90, 225)} />
          <div style={{position: 'absolute', left: 640, width: 370, top: SAFE.top + 40}}>
            <div style={{...caps(21, 5), borderBottom: `2px solid ${INK}`, paddingBottom: 16}}>The piece</div>
            <RiseLine t={t} at={108} style={{marginTop: 40}}>
              <div style={{fontFamily: SERIF, fontSize: 110, lineHeight: 0.95}}>{masthead}<br />{words[1]}</div>
            </RiseLine>
            <div style={{marginTop: 50, fontFamily: SANS, fontSize: 36, lineHeight: 1.55, opacity: progress(t, 116, 134), transform: `translateY(${mix(30, 0, progress(t, 116, 142, EASE_OUT))}px)`}}>
              {standfirst}
            </div>
            <div style={{width: 370 * progress(t, 130, 170, EASE_OUT), height: 2, background: INK, marginTop: 44}} />
            {facts.styling ? (
              <div style={{marginTop: 44, fontFamily: SERIF, fontStyle: 'italic', fontSize: 42, lineHeight: 1.3, opacity: progress(t, 140, 164)}}>{facts.styling}</div>
            ) : null}
          </div>
        </Mask>
      ) : null}

      {/* 3. Portrait with pull quote */}
      {t >= 204 && t < 330 ? (
        <Mask p={progress(t, 204, 226)} from="bottom" style={{background: STOCK}}>
          <Plate src={src} frame={{x: 110, y: 270, width: 860, height: 900}} camera={drift({x: 0.44, y: 0.24, zoom: 1.3}, {x: 0.45, y: 0.3, zoom: 1.18}, 204, 330)} keyline={INK} />
          <div style={{...COLUMN, top: 1220, textAlign: 'center'}}>
            <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 58, lineHeight: 1.18, opacity: progress(t, 226, 244), transform: `translateY(${mix(34, 0, progress(t, 226, 252, EASE_OUT))}px)`}}>
              &ldquo;{quote}&rdquo;
            </div>
            <div style={{...caps(21, 5), marginTop: 30, opacity: progress(t, 246, 266)}}>{brand.businessName}</div>
          </div>
        </Mask>
      ) : null}

      {/* 4. Back page: shop the story */}
      {t >= 308 ? (
        <Mask p={progress(t, 308, 330)} from="left" style={{background: STOCK}}>
          <div style={{...COLUMN, top: SAFE.top - 20, borderBottom: `2px solid ${INK}`, paddingBottom: 14, textAlign: 'center', ...caps(24, 8)}}>{brand.businessName}</div>
          <Plate src={src} frame={{x: 190, y: 335, width: 700, height: 720}} camera={drift({x: 0.47, y: 0.38, zoom: 1.0}, {x: 0.47, y: 0.38, zoom: 1.07}, 308, 450)} keyline={INK} />
          <div style={{...COLUMN, top: 1088, textAlign: 'center'}}>
            <RiseLine t={t} at={328}>
              <div style={{fontFamily: SERIF, fontSize: 46, lineHeight: 1.08}}>{product.name}</div>
            </RiseLine>
            <RiseLine t={t} at={336} style={{marginTop: 12}}>
              <PriceBlock product={product} size={60} note={26} />
            </RiseLine>
            <div style={{marginTop: 24}}>
              <Cta t={t} at={346} label={copy.cta || 'Shop the story'} background={INK} color={STOCK} outline />
            </div>
          </div>
        </Mask>
      ) : null}
    </AbsoluteFill>
  );
}
