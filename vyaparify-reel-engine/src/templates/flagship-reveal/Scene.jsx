import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {FramedCamera} from '../shared/flagship/FramedCamera';
import {loadFonts, SANS, SERIF} from '../shared/flagship/fonts';
import {EASE_OUT, RiseLine, mix, mixObject, progress} from '../shared/flagship/type';
import {SAFE} from '../shared/tokens';

loadFonts();

// Authored on a 450-frame (15 s) timeline and scaled to other durations.
const TIMELINE = 450;

const FULL = {x: 0, y: 0, width: 1080, height: 1920, topRadius: 0};
const ARCH = {x: 110, y: 270, width: 860, height: 940, topRadius: 430};
const CARD = {x: 190, y: 325, width: 700, height: 705, topRadius: 350};

function headlineLines(text) {
  return text.match(/[^.!?]+[.!?]?/g).map((s) => s.trim()).filter(Boolean);
}

export default function FlagshipReveal({brand, product, media, copy = {}}) {
  const {durationInFrames} = useVideoConfig();
  const t = (useCurrentFrame() * TIMELINE) / durationInFrames;
  const src = media.images[0]?.url;
  const colors = brand.colors || {};
  const paper = colors.secondary || '#FBF7F2';
  const ink = colors.primary || '#2B1D12';
  const accent = colors.accent || '#B8860B';
  const facts = product.facts || {};

  // Camera: drift down the trim, pull back to the whole look, then settle.
  const macroA = {x: 0.43, y: 0.33, zoom: 2.15};
  const macroB = {x: 0.5, y: 0.5, zoom: 1.95};
  const wide = {x: 0.47, y: 0.5, zoom: 1.0};
  let camera = mixObject(macroA, macroB, progress(t, 0, 105, (v) => v));
  camera = mixObject(camera, wide, progress(t, 92, 160));
  camera = mixObject(camera, {x: 0.47, y: 0.5, zoom: 1.05}, progress(t, 160, 235, (v) => v));
  camera = mixObject(camera, {x: 0.47, y: 0.4, zoom: 1.02}, progress(t, 232, 275));
  camera = mixObject(camera, {x: 0.47, y: 0.38, zoom: 1.08}, progress(t, 325, 450, (v) => v));

  const toArch = progress(t, 232, 275);
  const toCard = progress(t, 322, 362);
  const window = mixObject(mixObject(FULL, ARCH, toArch), CARD, toCard);
  const rule = progress(t, 262, 300, EASE_OUT);
  const shade = 1 - toArch;

  const headline = headlineLines(copy.headline || product.name);
  const eyebrow = {fontFamily: SANS, fontSize: 28, letterSpacing: 9, textTransform: 'uppercase'};
  const column = {position: 'absolute', left: SAFE.left, right: SAFE.right};

  return (
    <AbsoluteFill style={{background: paper, color: ink}}>
      {/* Fine arch outline that draws the eye to the window. */}
      <div
        style={{
          position: 'absolute',
          left: window.x - 22,
          top: window.y - 22,
          width: window.width + 44,
          height: window.height + 22,
          borderRadius: `${window.topRadius + 22}px ${window.topRadius + 22}px 0 0`,
          border: `2px solid ${accent}`,
          borderBottom: 'none',
          opacity: rule * 0.8,
        }}
      />
      <FramedCamera src={src} frame={window} camera={camera}>
        {/* Legibility shade only where type sits, only while full-bleed. */}
        <AbsoluteFill
          style={{
            background: 'linear-gradient(to bottom, rgba(22,10,6,0.34) 0%, rgba(22,10,6,0) 17%, rgba(22,10,6,0) 63%, rgba(22,10,6,0.55) 76%, rgba(22,10,6,0.68) 100%)',
            // Lighter during the macro so the shirt colour stays true.
            opacity: shade * mix(0.6, 1, progress(t, 92, 140)),
          }}
        />
      </FramedCamera>

      <div style={{...column, top: SAFE.top + 10, textAlign: 'center', color: '#FFF9F1', opacity: shade}}>
        <div style={eyebrow}>{brand.businessName}</div>
      </div>

      {/* 1. Hook */}
      <div style={{...column, bottom: SAFE.bottom + 20, color: '#FFF9F1', textShadow: '0 2px 24px rgba(20,8,4,0.55)'}}>
        <RiseLine t={t} at={-24} out={82}>
          <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 132, lineHeight: 1}}>Look closer.</div>
        </RiseLine>
        <RiseLine t={t} at={14} out={86} style={{marginTop: 26}}>
          <div style={{fontFamily: SANS, fontSize: 36, lineHeight: 1.35, maxWidth: 760}}>{product.features?.[0]}</div>
        </RiseLine>
      </div>

      {/* 2. Headline over the full look */}
      <div style={{...column, bottom: SAFE.bottom + 20, color: '#FFF9F1', textShadow: '0 2px 24px rgba(20,8,4,0.55)'}}>
        {headline.map((line, i) => (
          <RiseLine key={line} t={t} at={142 + i * 16} out={220 + i * 3}>
            <div style={{fontFamily: SERIF, fontStyle: i === headline.length - 1 ? 'italic' : 'normal', fontSize: headline.length > 1 ? 112 : 88, lineHeight: 1.04}}>
              {line}
            </div>
          </RiseLine>
        ))}
      </div>

      {/* 3 and 4. The name stays on screen and travels from the arch to the purchase card. */}
      <div style={{...column, top: mix(ARCH.y + ARCH.height + 40, CARD.y + CARD.height + 32, toCard), textAlign: 'center'}}>
        <RiseLine t={t} at={262}>
          <div style={{fontFamily: SERIF, fontSize: mix(66, 49, toCard), lineHeight: 1.08}}>{product.name}</div>
        </RiseLine>
      </div>
      <div style={{...column, top: ARCH.y + ARCH.height + 225, textAlign: 'center'}}>
        <RiseLine t={t} at={276} out={326}>
          <div style={{...eyebrow, fontSize: 27, letterSpacing: 6, color: ink}}>{copy.subheadline || product.features?.[1]}</div>
        </RiseLine>
      </div>
      <div style={{...column, top: CARD.y + CARD.height + 105, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <RiseLine t={t} at={350}>
          <div style={{fontFamily: SANS, fontWeight: 500, fontSize: 70, lineHeight: 1.15}}>{product.priceLabel}</div>
        </RiseLine>
        <RiseLine t={t} at={358} style={{marginTop: 4}}>
          <div style={{fontFamily: SANS, fontSize: 28, lineHeight: 1.45}}>
            {facts.xlPricing ? <div>{facts.xlPricing}</div> : null}
            {facts.dispatch ? <div>{facts.dispatch}</div> : null}
          </div>
        </RiseLine>
        <div
          style={{
            marginTop: 22,
            background: ink,
            color: paper,
            fontFamily: SANS,
            fontWeight: 500,
            fontSize: 32,
            letterSpacing: 6,
            textTransform: 'uppercase',
            padding: '24px 72px',
            opacity: progress(t, 366, 384),
            transform: `translateY(${mix(24, 0, progress(t, 366, 392, EASE_OUT))}px)`,
          }}
        >
          {copy.cta || 'Shop now'}
        </div>
      </div>
      <div style={{...column, top: SAFE.top + 6, textAlign: 'center', opacity: toArch * (1 - progress(t, 232, 236)) + progress(t, 362, 384)}}>
        <div style={{...eyebrow, fontSize: 24}}>{brand.businessName}</div>
      </div>
    </AbsoluteFill>
  );
}
