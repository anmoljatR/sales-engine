import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {wipe} from '@remotion/transitions/wipe';
import {slide} from '@remotion/transitions/slide';
import {fade} from '@remotion/transitions/fade';
import {MediaLayer} from '../shared/MediaLayer';
import {AnimatedTitle} from '../shared/AnimatedTitle';
import {PriceTag} from '../shared/PriceTag';
import {CtaButton} from '../shared/CtaButton';
import {BrandBadge} from '../shared/BrandBadge';
import {SafeArea} from '../shared/SafeArea';
import {Vignette} from '../shared/Vignette';
import {AudioLayer} from '../shared/AudioLayer';
import {Reel} from '../shared/Reel';
import {ColourSwatchStrip} from '../shared/ColourSwatchStrip';
import {planScenes} from '../shared/timing';
import {imageAt} from '../shared/media';
import {themeFor} from '../shared/theme';
import {resolveCopy} from '../shared/copy';

// Colour is the hero. The swatch palette animates in first, followed by a full-bleed
// hero shot, a tiled multi-image variant array, and a styled close with price.
export default function ColourCollection(props) {
  const {brand, product, media, music, voiceOver} = props;
  const {durationInFrames, fps} = useVideoConfig();
  const theme = themeFor(brand.colors);
  const copy = resolveCopy(props);
  const images = media.images;

  // Build swatches: prefer named variants that look like colours, then brand palette.
  const variantSwatches = buildSwatches(product.variants, theme);

  const plan = planScenes(durationInFrames, [
    {key: 'palette', weight: 0.25},
    {key: 'hero', weight: 0.3},
    {key: 'array', weight: 0.25},
    {key: 'close', weight: 0.2},
  ]);
  const f = Object.fromEntries(plan.map((s) => [s.key, s.frames]));

  const colourCount = variantSwatches.length || images.length;
  const colourLabel = colourCount > 1
    ? `${copy.availableIn} ${colourCount} colours`
    : copy.collectionIntro;

  const scenes = [
    {
      key: 'palette',
      frames: f.palette,
      transition: () => wipe({direction: 'from-right'}),
      content: (
        <AbsoluteFill style={{background: theme.primary}}>
          <MediaLayer
            src={imageAt(images, 0)}
            durationInFrames={f.palette}
            zoomFrom={1.15}
            zoomTo={1.05}
            fallback={theme.primary}
          />
          <AbsoluteFill style={{background: `${theme.primary}cc`}} />
          <SafeArea justify="space-between">
            <BrandBadge logoUrl={brand.logoUrl} businessName={brand.businessName} color={theme.onPrimary} />
            <div>
              <div
                style={{
                  color: theme.onPrimary,
                  fontFamily: 'Helvetica Neue, Arial, sans-serif',
                  fontSize: 36,
                  letterSpacing: 8,
                  textTransform: 'uppercase',
                  opacity: 0.75,
                  marginBottom: 32,
                }}
              >
                {copy.collectionIntro}
              </div>
              <AnimatedTitle
                text={product.name}
                fontFamily="Georgia, serif"
                fontSize={96}
                fontWeight={400}
                lineHeight={1.05}
                color={theme.onPrimary}
                delay={4}
                stagger={1}
              />
              <div style={{height: 48}} />
              <ColourSwatchStrip swatches={variantSwatches} delay={12} size={72} />
            </div>
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'hero',
      frames: f.hero,
      transition: () => slide({direction: 'from-left'}),
      content: (
        <AbsoluteFill>
          <MediaLayer src={imageAt(images, 0)} durationInFrames={f.hero} zoomFrom={1.1} zoomTo={1.0} />
          <Vignette strength={0.3} bottomStrength={0.6} />
          <SafeArea justify="flex-end">
            <div
              style={{
                color: '#ffffff',
                fontFamily: 'Helvetica Neue, Arial, sans-serif',
                fontSize: 32,
                letterSpacing: 7,
                textTransform: 'uppercase',
                opacity: 0.85,
                marginBottom: 16,
              }}
            >
              {colourLabel}
            </div>
            <AnimatedTitle
              text={copy.headline}
              fontSize={120}
              fontWeight={900}
              lineHeight={0.95}
              letterSpacing={-3}
              delay={4}
              stagger={1.5}
            />
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'array',
      frames: f.array,
      transition: () => wipe({direction: 'from-top'}),
      content: images.length >= 2 ? (
        <ColourArray images={images} durationInFrames={f.array} theme={theme} copy={copy} />
      ) : (
        <AbsoluteFill>
          <MediaLayer src={imageAt(images, 0)} durationInFrames={f.array} zoomFrom={1.05} zoomTo={1.15} panX={60} />
          <Vignette bottomStrength={0.5} />
          <SafeArea justify="flex-end">
            <AnimatedTitle text={copy.stylingTag} fontSize={80} fontWeight={700} delay={4} stagger={1.2} />
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'close',
      frames: f.close,
      content: (
        <AbsoluteFill style={{background: theme.secondary}}>
          <SafeArea justify="center" align="center">
            <div
              style={{
                color: theme.text,
                fontFamily: 'Helvetica Neue, Arial, sans-serif',
                fontSize: 54,
                fontWeight: 800,
                marginBottom: 16,
                textAlign: 'center',
              }}
            >
              {product.name}
            </div>
            {colourCount > 1 ? (
              <div
                style={{
                  color: theme.text,
                  fontFamily: 'Helvetica Neue, Arial, sans-serif',
                  fontSize: 32,
                  opacity: 0.65,
                  marginBottom: 40,
                  letterSpacing: 4,
                  textTransform: 'uppercase',
                }}
              >
                {colourLabel}
              </div>
            ) : null}
            <PriceTag
              priceLabel={product.priceLabel}
              compareAtLabel={product.compareAtLabel}
              background={theme.primary}
              color={theme.onPrimary}
              appearAt={Math.round(fps * 0.3)}
            />
            <div style={{height: 56}} />
            <CtaButton
              label={copy.cta}
              appearAt={Math.round(fps * 0.8)}
              background={theme.accent}
              color={theme.onAccent}
            />
          </SafeArea>
        </AbsoluteFill>
      ),
    },
  ];

  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Reel scenes={scenes} />
      <AudioLayer music={music} voiceOver={voiceOver} />
    </AbsoluteFill>
  );
}

// Two-column tiled view of multiple product images, panning slowly.
function ColourArray({images, durationInFrames, theme, copy}) {
  const cols = images.length >= 3 ? 3 : 2;
  const tiles = images.slice(0, cols);
  return (
    <AbsoluteFill style={{background: theme.primary, display: 'flex', flexDirection: 'column'}}>
      <div style={{flex: 1, display: 'flex', gap: 6, overflow: 'hidden'}}>
        {tiles.map((img, i) => (
          <div key={i} style={{flex: 1, position: 'relative', overflow: 'hidden'}}>
            <MediaLayer
              src={img.url}
              durationInFrames={durationInFrames}
              zoomFrom={1.08}
              zoomTo={1.18}
              panX={i % 2 === 0 ? -20 : 20}
            />
          </div>
        ))}
      </div>
      <div
        style={{
          background: theme.primary,
          padding: '32px 80px',
          color: theme.onPrimary,
          fontFamily: 'Helvetica Neue, Arial, sans-serif',
          fontSize: 36,
          letterSpacing: 6,
          textTransform: 'uppercase',
          textAlign: 'center',
        }}
      >
        {copy.collectionIntro}
      </div>
    </AbsoluteFill>
  );
}

// Build swatches from variant labels and brand palette.
// Never invents colours — uses only real brand data or neutral fallbacks.
function buildSwatches(variants = [], theme) {
  const colorWords = /^(red|blue|green|yellow|pink|purple|orange|black|white|grey|gray|brown|navy|beige|cream|ivory|maroon|teal|olive|coral|gold|silver|rose|indigo|violet|magenta|cyan|lime|amber|tan|khaki|aqua)$/i;
  const named = variants
    .filter((v) => v.available !== false && colorWords.test((v.label || '').trim()))
    .map((v) => ({label: v.label, color: labelToHex(v.label)}));
  if (named.length >= 2) return named;

  // Fall back to brand palette as swatches (only if they differ from default).
  const palette = [theme.primary, theme.secondary, theme.accent].filter(Boolean);
  return palette.slice(0, 4).map((c) => ({label: '', color: c}));
}

const COLOR_MAP = {
  red: '#e53e3e', blue: '#3182ce', green: '#38a169', yellow: '#d69e2e',
  pink: '#ed64a6', purple: '#805ad5', orange: '#dd6b20', black: '#1a1a1a',
  white: '#f7f7f7', grey: '#718096', gray: '#718096', brown: '#744210',
  navy: '#1a365d', beige: '#d6b896', cream: '#fffde7', ivory: '#fffff0',
  maroon: '#702459', teal: '#285e61', olive: '#5f6306', coral: '#fc6d58',
  gold: '#c8980a', silver: '#a0aec0', rose: '#f56565', indigo: '#4c51bf',
  violet: '#6b46c1', magenta: '#c53030', cyan: '#0bc5ea', lime: '#68d391',
  amber: '#d97706', tan: '#c3a177', khaki: '#c2a870', aqua: '#00b5d8',
};

function labelToHex(label) {
  return COLOR_MAP[(label || '').trim().toLowerCase()] || '#888888';
}
