import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import {MediaLayer} from '../shared/MediaLayer';
import {AnimatedTitle} from '../shared/AnimatedTitle';
import {CtaButton} from '../shared/CtaButton';
import {BrandBadge} from '../shared/BrandBadge';
import {SafeArea} from '../shared/SafeArea';
import {Vignette} from '../shared/Vignette';
import {AudioLayer} from '../shared/AudioLayer';
import {Reel} from '../shared/Reel';
import {SavingsBadge} from '../shared/SavingsBadge';
import {planScenes} from '../shared/timing';
import {imageAt} from '../shared/media';
import {themeFor} from '../shared/theme';
import {resolveCopy} from '../shared/copy';

// Direct-response ad. High visual energy separates it from the elegant sale-tag template:
// stark typography, swing-in urgency badge, stacked bullet features, and a flashing CTA.
export default function DirectSales(props) {
  const {brand, product, media, music, voiceOver} = props;
  const {durationInFrames, fps} = useVideoConfig();
  const theme = themeFor(brand.colors);
  const copy = resolveCopy(props);
  const images = media.images;
  const features = (product.features || []).slice(0, 3);

  // Compute savings label from price and compareAtPrice when available.
  const savingsLabel = computeSavings(product);

  const plan = planScenes(durationInFrames, [
    {key: 'hook', weight: 0.2},
    {key: 'offer', weight: 0.3},
    {key: 'bullets', weight: 0.25},
    {key: 'cta', weight: 0.25},
  ]);
  const f = Object.fromEntries(plan.map((s) => [s.key, s.frames]));

  const scenes = [
    {
      key: 'hook',
      frames: f.hook,
      transition: () => fade(),
      content: (
        <AbsoluteFill>
          <MediaLayer src={imageAt(images, 0)} durationInFrames={f.hook} zoomFrom={1.08} zoomTo={1.22} />
          <Vignette bottomStrength={0.65} />
          <SafeArea justify="space-between">
            <BrandBadge logoUrl={brand.logoUrl} businessName={brand.businessName} />
            <AnimatedTitle
              text={copy.hookUrgency}
              fontSize={128}
              fontWeight={900}
              lineHeight={0.92}
              letterSpacing={-4}
              textTransform="uppercase"
              delay={2}
              stagger={2}
            />
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'offer',
      frames: f.offer,
      transition: () => slide({direction: 'from-bottom'}),
      content: (
        <AbsoluteFill>
          <MediaLayer
            src={imageAt(images, 1) || imageAt(images, 0)}
            durationInFrames={f.offer}
            zoomFrom={1.05}
            zoomTo={1.15}
            panX={-50}
          />
          <Vignette strength={0.35} bottomStrength={0.6} />
          {savingsLabel ? (
            <SavingsBadge
              label={savingsLabel}
              sublabel={copy.limitedTime}
              background={theme.accent}
              color={theme.onAccent}
              appearAt={6}
            />
          ) : null}
          <SafeArea justify="flex-end">
            {product.compareAtLabel ? (
              <div
                style={{
                  color: '#ffffff',
                  fontFamily: 'Helvetica Neue, Arial, sans-serif',
                  fontSize: 56,
                  textDecoration: 'line-through',
                  opacity: 0.55,
                  marginBottom: 8,
                }}
              >
                {product.compareAtLabel}
              </div>
            ) : null}
            <AnimatedTitle
              text={product.priceLabel}
              fontSize={148}
              fontWeight={900}
              letterSpacing={-5}
              lineHeight={0.92}
              delay={4}
              stagger={2.5}
            />
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'bullets',
      frames: f.bullets,
      transition: () => slide({direction: 'from-right'}),
      content: (
        <AbsoluteFill style={{background: theme.primary}}>
          <MediaLayer
            src={imageAt(images, 0)}
            durationInFrames={f.bullets}
            zoomFrom={1.2}
            zoomTo={1.3}
            panX={60}
          />
          <AbsoluteFill style={{background: `${theme.primary}c8`}} />
          <SafeArea justify="center">
            {features.length > 0 ? (
              <BulletFeatureList features={features} color={theme.onPrimary} accent={theme.accent} fps={fps} />
            ) : (
              <AnimatedTitle
                text={copy.craft}
                fontSize={72}
                fontWeight={700}
                color={theme.onPrimary}
                delay={4}
                stagger={1}
              />
            )}
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'cta',
      frames: f.cta,
      content: (
        <AbsoluteFill style={{background: theme.accent}}>
          <MediaLayer
            src={imageAt(images, 0)}
            durationInFrames={f.cta}
            zoomFrom={1.0}
            zoomTo={1.06}
            fallback={theme.accent}
          />
          <AbsoluteFill style={{background: `${theme.accent}d0`}} />
          <SafeArea justify="center" align="center">
            <div
              style={{
                color: theme.onAccent,
                fontFamily: 'Helvetica Neue, Arial, sans-serif',
                fontSize: 32,
                fontWeight: 800,
                letterSpacing: 6,
                textTransform: 'uppercase',
                marginBottom: 20,
              }}
            >
              {copy.limitedTime}
            </div>
            <div
              style={{
                color: theme.onAccent,
                fontFamily: 'Helvetica Neue, Arial, sans-serif',
                fontSize: 70,
                fontWeight: 900,
                marginBottom: 8,
                letterSpacing: -2,
              }}
            >
              {product.priceLabel}
            </div>
            {product.compareAtLabel ? (
              <div
                style={{
                  color: theme.onAccent,
                  fontFamily: 'Helvetica Neue, Arial, sans-serif',
                  fontSize: 44,
                  textDecoration: 'line-through',
                  opacity: 0.55,
                  marginBottom: 48,
                }}
              >
                {product.compareAtLabel}
              </div>
            ) : (
              <div style={{height: 48}} />
            )}
            <FlashCta label={copy.cta} background={theme.onAccent} color={theme.accent} fps={fps} />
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

// Staggered bullet list with accent tick marks.
function BulletFeatureList({features, color, accent, fps}) {
  const frame = useCurrentFrame();
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 36}}>
      {features.map((text, i) => {
        const p = spring({frame: frame - i * 7, fps, config: {damping: 200, stiffness: 160}});
        return (
          <div
            key={`${text}-${i}`}
            style={{
              opacity: p,
              transform: `translateX(${(1 - p) * -50}px)`,
              display: 'flex',
              gap: 28,
              alignItems: 'center',
            }}
          >
            <span
              style={{
                color: accent,
                fontFamily: 'Helvetica Neue, Arial, sans-serif',
                fontSize: 48,
                fontWeight: 900,
                flexShrink: 0,
              }}
            >
              ✓
            </span>
            <span
              style={{
                color,
                fontFamily: 'Helvetica Neue, Arial, sans-serif',
                fontSize: 52,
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

// CTA button with an urgency pulsing ring.
function FlashCta({label, background, color, fps}) {
  const frame = useCurrentFrame();
  const p = spring({frame, fps, config: {damping: 18, stiffness: 160}});
  const ring = 1 + 0.04 * Math.sin((frame / fps) * Math.PI * 3);

  return (
    <div style={{position: 'relative', display: 'inline-block'}}>
      <div
        style={{
          position: 'absolute',
          inset: -12,
          borderRadius: 24,
          border: `4px solid ${background}`,
          opacity: 0.4,
          transform: `scale(${ring})`,
          pointerEvents: 'none',
        }}
      />
      <CtaButton label={label} background={background} color={color} appearAt={0} pulse={false} fontSize={52} />
    </div>
  );
}

// Returns a badge label when a compare-at price signals a discount.
// Shows the sale price so the badge reinforces the offer scene's main price.
function computeSavings(product) {
  if (product.compareAtLabel) {
    return product.priceLabel || 'SALE';
  }
  return null;
}
