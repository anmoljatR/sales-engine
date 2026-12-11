import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {slide} from '@remotion/transitions/slide';
import {wipe} from '@remotion/transitions/wipe';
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
import {SplitPanel} from '../shared/SplitPanel';
import {planScenes} from '../shared/timing';
import {imageAt} from '../shared/media';
import {themeFor} from '../shared/theme';
import {resolveCopy} from '../shared/copy';

// Benefit-led edit with a unique numbered structure no other template uses.
// Scene 1: punchy hook + "why choose" question. Scene 2: reason 01 as a split-screen card.
// Scene 3: reasons 02 and 03 stagger-reveal over the product. Scene 4: price close.
export default function ThreeReasons(props) {
  const {brand, product, media, music, voiceOver} = props;
  const {durationInFrames, fps} = useVideoConfig();
  const theme = themeFor(brand.colors);
  const copy = resolveCopy(props);
  const images = media.images;

  // Ensure three reasons; fall back to generic selling points when features are sparse.
  const rawFeatures = product.features || [];
  const DEFAULTS = ['Premium quality you can feel', 'Designed for everyday use', 'Fast shipping, easy returns'];
  const reasons = [
    rawFeatures[0] || DEFAULTS[0],
    rawFeatures[1] || DEFAULTS[1],
    rawFeatures[2] || DEFAULTS[2],
  ];

  const plan = planScenes(durationInFrames, [
    {key: 'hook', weight: 0.2},
    {key: 'reason1', weight: 0.25},
    {key: 'reasons23', weight: 0.3},
    {key: 'close', weight: 0.25},
  ]);
  const f = Object.fromEntries(plan.map((s) => [s.key, s.frames]));

  const scenes = [
    {
      key: 'hook',
      frames: f.hook,
      transition: () => slide({direction: 'from-right'}),
      content: (
        <AbsoluteFill>
          <MediaLayer src={imageAt(images, 0)} durationInFrames={f.hook} zoomFrom={1.1} zoomTo={1.25} />
          <Vignette bottomStrength={0.6} />
          <SafeArea justify="space-between">
            <BrandBadge logoUrl={brand.logoUrl} businessName={brand.businessName} />
            <div>
              <div
                style={{
                  color: theme.accent,
                  fontFamily: 'Helvetica Neue, Arial, sans-serif',
                  fontSize: 34,
                  fontWeight: 800,
                  letterSpacing: 6,
                  textTransform: 'uppercase',
                  marginBottom: 18,
                }}
              >
                {copy.whyChoose}
              </div>
              <AnimatedTitle
                text={product.name}
                fontSize={116}
                fontWeight={900}
                lineHeight={0.95}
                letterSpacing={-3}
                delay={4}
                stagger={1.6}
              />
            </div>
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'reason1',
      frames: f.reason1,
      transition: () => wipe({direction: 'from-left'}),
      content: (
        <SplitPanel
          imageHeight={0.55}
          panelBackground={theme.accent}
          imageChildren={
            <MediaLayer
              src={imageAt(images, 1) || imageAt(images, 0)}
              durationInFrames={f.reason1}
              zoomFrom={1.15}
              zoomTo={1.05}
              panX={-40}
            />
          }
          panelChildren={<ReasonCard number="01" text={reasons[0]} color={theme.onAccent} fps={fps} />}
        />
      ),
    },
    {
      key: 'reasons23',
      frames: f.reasons23,
      transition: () => slide({direction: 'from-bottom'}),
      content: (
        <AbsoluteFill>
          <MediaLayer
            src={imageAt(images, 2) || imageAt(images, 0)}
            durationInFrames={f.reasons23}
            zoomFrom={1.2}
            zoomTo={1.1}
            panX={40}
          />
          <AbsoluteFill style={{background: `${theme.primary}c0`}} />
          <SafeArea justify="center">
            <ReasonsList reasons={[reasons[1], reasons[2]]} color={theme.onPrimary} accent={theme.accent} fps={fps} />
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'close',
      frames: f.close,
      content: (
        <AbsoluteFill style={{background: theme.primary}}>
          <MediaLayer src={imageAt(images, 0)} durationInFrames={f.close} zoomFrom={1.0} zoomTo={1.05} />
          <AbsoluteFill
            style={{background: `linear-gradient(to bottom, ${theme.primary}00 0%, ${theme.primary} 70%)`}}
          />
          <SafeArea justify="flex-end" align="center">
            <div
              style={{
                color: theme.onPrimary,
                fontFamily: 'Helvetica Neue, Arial, sans-serif',
                fontSize: 50,
                fontWeight: 800,
                marginBottom: 36,
                textAlign: 'center',
                letterSpacing: -1,
              }}
            >
              {product.name}
            </div>
            <PriceTag
              priceLabel={product.priceLabel}
              compareAtLabel={product.compareAtLabel}
              background={theme.accent}
              color={theme.onAccent}
              appearAt={Math.round(fps * 0.25)}
            />
            <div style={{height: 56}} />
            <CtaButton
              label={copy.cta}
              appearAt={Math.round(fps * 0.75)}
              background={theme.secondary}
              color={theme.onSecondary}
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

// Single numbered reason card: large accent number + benefit text.
function ReasonCard({number, text, color, fps}) {
  const frame = useCurrentFrame();
  const p = spring({frame: frame - 4, fps, config: {damping: 200, stiffness: 160}});
  return (
    <div
      style={{
        opacity: p,
        transform: `translateY(${(1 - p) * 30}px)`,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      <span
        style={{
          color,
          fontFamily: 'Helvetica Neue, Arial, sans-serif',
          fontSize: 80,
          fontWeight: 900,
          letterSpacing: -2,
          lineHeight: 1,
          opacity: 0.5,
        }}
      >
        {number}
      </span>
      <span
        style={{
          color,
          fontFamily: 'Helvetica Neue, Arial, sans-serif',
          fontSize: 48,
          fontWeight: 700,
          lineHeight: 1.25,
        }}
      >
        {text}
      </span>
    </div>
  );
}

// Two-reason staggered list for reasons 2 and 3.
function ReasonsList({reasons, color, accent, fps}) {
  const frame = useCurrentFrame();
  const numbers = ['02', '03'];
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 48, width: '100%'}}>
      {reasons.map((text, i) => {
        const p = spring({frame: frame - i * 10, fps, config: {damping: 200, stiffness: 140}});
        return (
          <div
            key={`${text}-${i}`}
            style={{
              opacity: p,
              transform: `translateX(${(1 - p) * -60}px)`,
              display: 'flex',
              alignItems: 'flex-start',
              gap: 32,
            }}
          >
            <span
              style={{
                color: accent,
                fontFamily: 'Helvetica Neue, Arial, sans-serif',
                fontSize: 56,
                fontWeight: 900,
                letterSpacing: -2,
                lineHeight: 1,
                flexShrink: 0,
              }}
            >
              {numbers[i]}
            </span>
            <span
              style={{
                color,
                fontFamily: 'Helvetica Neue, Arial, sans-serif',
                fontSize: 54,
                fontWeight: 600,
                lineHeight: 1.2,
              }}
            >
              {text}
            </span>
          </div>
        );
      })}
    </div>
  );
}
