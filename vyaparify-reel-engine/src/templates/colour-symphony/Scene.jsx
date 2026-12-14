import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FramedCamera} from '../shared/flagship/FramedCamera';
import {loadFonts, SANS, SERIF} from '../shared/flagship/fonts';
import {EASE_OUT, RiseLine, mix, mixObject, progress} from '../shared/flagship/type';
import {COLUMN, ColourWipe, Cta, Wordmark, caps, useTheme, useTimeline} from '../shared/flagship/system';
import {SAFE} from '../shared/tokens';

loadFonts();

// Background tints only, chosen from the colour word in each product's own name.
// The photographs themselves are never tinted.
const TINTS = [
  ['rani pink', 'Rani Pink', '#8E0E49'],
  ['black', 'Black', '#161313'],
  ['navy', 'Navy', '#141B4D'],
  ['orange', 'Orange', '#A93D0C'],
  ['maroon', 'Maroon', '#5E0F1C'],
];

function describe(item, fallback) {
  const hit = TINTS.find(([key]) => (item.colour || item.name).toLowerCase().includes(key));
  return {...item, word: hit ? hit[1] : item.name.split(' ')[0], tint: hit ? hit[2] : fallback};
}

export default function ColourSymphony({brand, product, media, collection = [], copy = {}}) {
  const t = useTimeline();
  const {paper, ink} = useTheme(brand);
  const items = [{name: product.name, colour: product.facts?.colourName, imageUrl: media.images[0]?.url, priceLabel: product.priceLabel}, ...collection]
    .slice(0, 5)
    .map((item) => describe(item, ink));
  const n = items.length;
  const opener = 54;
  const lineupAt = 324;
  const beat = (lineupAt - opener) / n;
  const title = copy.headline && copy.headline !== product.name ? copy.headline : 'Find your colour.';

  const slide = (item, i) => {
    const start = opener + beat * i;
    const move = progress(t, start - 12, start + beat + 12, (v) => v);
    return (
      <AbsoluteFill style={{background: item.tint, color: '#FFF9F1'}}>
        <FramedCamera src={item.imageUrl} frame={{x: 0, y: 0, width: 1080, height: 1400}} camera={mixObject({x: 0.47, y: 0.34, zoom: 1.1}, {x: 0.47, y: 0.38, zoom: 1.0}, move)} />
        <div style={{...COLUMN, top: 1425, textAlign: 'center'}}>
          <RiseLine t={t} at={start - 6}>
            <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: item.word.length > 7 ? 150 : 176, lineHeight: 1}}>{item.word}</div>
          </RiseLine>
          <div style={{fontFamily: SANS, fontSize: 28, lineHeight: 1.4, marginTop: 16}}>{item.name}</div>
          <div style={{fontFamily: SANS, fontWeight: 500, fontSize: 40, marginTop: 8}}>{item.priceLabel}</div>
        </div>
        <Wordmark name={brand.businessName} style={{position: 'absolute', top: 1800, left: 0, right: 0, opacity: 0.8}} />
      </AbsoluteFill>
    );
  };

  const current = Math.max(0, Math.min(n - 1, Math.floor((t - opener + 8) / beat)));
  const tile = {w: 290, h: 385, gap: 25};
  const cols = 3;

  return (
    <AbsoluteFill style={{background: paper, color: ink}}>
      {/* 1. Opener: one slat per real product */}
      {t < opener + 14 ? (
        <AbsoluteFill>
          {items.map((item, i) => (
            <FramedCamera
              key={item.imageUrl}
              src={item.imageUrl}
              frame={{x: (1080 / n) * i, y: mix(i % 2 ? -360 : 360, 0, progress(t, -14 + i * 3, 22 + i * 3, EASE_OUT)), width: 1080 / n - 6, height: 1920}}
              camera={{x: 0.47, y: 0.42, zoom: 1.0}}
            />
          ))}
          <div style={{position: 'absolute', left: 0, right: 0, top: 1140, height: 230, background: paper, textAlign: 'center', paddingTop: 40}}>
            <RiseLine t={t} at={4}>
              <div style={{fontFamily: SERIF, fontSize: 118, lineHeight: 1.1}}>{title}</div>
            </RiseLine>
          </div>
        </AbsoluteFill>
      ) : null}

      {/* 2. One beat per product, each led in by its own colour */}
      {t >= opener - 10 && t < lineupAt + 14 ? (
        <AbsoluteFill>
          {current > 0 ? slide(items[current - 1], current - 1) : null}
          <ColourWipe p={progress(t, opener + beat * current - 8, opener + beat * current + 12)} colour={items[current].tint}>
            {slide(items[current], current)}
          </ColourWipe>
        </AbsoluteFill>
      ) : null}

      {/* 3. Line-up */}
      {t >= lineupAt - 8 ? (
        <ColourWipe p={progress(t, lineupAt - 8, lineupAt + 14)} colour={items[0].tint}>
          <AbsoluteFill style={{background: paper}}>
            <div style={{...COLUMN, top: SAFE.top - 70, textAlign: 'center'}}>
              <Wordmark name={brand.businessName} />
              <div style={{fontFamily: SERIF, fontSize: 92, marginTop: 14, lineHeight: 1.05}}>{title}</div>
            </div>
            {items.map((item, i) => {
              const row = Math.floor(i / cols);
              const inRow = row === 0 ? Math.min(cols, n) : n - cols;
              const left = (1080 - inRow * tile.w - (inRow - 1) * tile.gap) / 2 + (i % cols) * (tile.w + tile.gap);
              const top = 380 + row * (tile.h + 95);
              const enter = progress(t, lineupAt + 6 + i * 5, lineupAt + 34 + i * 5, EASE_OUT);
              return (
                <div key={item.imageUrl} style={{opacity: enter, transform: `translateY(${mix(60, 0, enter)}px)`}}>
                  <FramedCamera src={item.imageUrl} frame={{x: left, y: top, width: tile.w, height: tile.h}} camera={{x: 0.47, y: 0.36, zoom: 1.04}} />
                  <div style={{position: 'absolute', left, width: tile.w, top: top + tile.h, height: 8, background: item.tint}} />
                  <div style={{position: 'absolute', left, width: tile.w, top: top + tile.h + 18, textAlign: 'center'}}>
                    <div style={{...caps(24, 4), fontWeight: 500}}>{item.word}</div>
                    <div style={{fontFamily: SANS, fontSize: 26}}>{item.priceLabel}</div>
                  </div>
                </div>
              );
            })}
            <div style={{...COLUMN, top: 1322, textAlign: 'center'}}>
              <Cta t={t} at={lineupAt + 36} sweepAt={lineupAt + 76} label={copy.cta || 'Shop the colours'} background={ink} color={paper} />
              <div style={{fontFamily: SANS, fontSize: 24, marginTop: 16, opacity: progress(t, lineupAt + 46, lineupAt + 66)}}>Each piece is sold separately. Check its page for sizes and size pricing.</div>
            </div>
          </AbsoluteFill>
        </ColourWipe>
      ) : null}
    </AbsoluteFill>
  );
}
