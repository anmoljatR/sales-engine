import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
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
import {planScenes} from '../shared/timing';
import {imageAt} from '../shared/media';
import {themeFor} from '../shared/theme';
import {resolveCopy} from '../shared/copy';

// Offer-led edit. The price tag swings in over the hero photo; the compare-at
// price is struck through to show the saving.
export default function SaleTag(props) {
  const {brand, product, media, music, voiceOver} = props;
  const {durationInFrames, fps} = useVideoConfig();
  const theme = themeFor(brand.colors);
  const copy = resolveCopy(props);
  const images = media.images;

  const plan = planScenes(durationInFrames, [
    {key: 'hero', weight: 0.4},
    {key: 'compare', weight: 0.35},
    {key: 'close', weight: 0.25},
  ]);
  const f = Object.fromEntries(plan.map((s) => [s.key, s.frames]));

  const scenes = [
    {
      key: 'hero',
      frames: f.hero,
      transition: () => fade(),
      content: (
        <AbsoluteFill>
          <MediaLayer src={imageAt(images, 0)} durationInFrames={f.hero} zoomFrom={1.05} zoomTo={1.2} />
          <Vignette />
          <SafeArea>
            <BrandBadge logoUrl={brand.logoUrl} businessName={brand.businessName} />
          </SafeArea>
          <SafeArea justify="flex-end">
            <AnimatedTitle text={copy.headline} fontSize={88} fontWeight={800} delay={0} stagger={1.2} />
          </SafeArea>
          <OfferTag priceLabel={product.priceLabel} tag={copy.tag} background={theme.accent} color={theme.onAccent} />
        </AbsoluteFill>
      ),
    },
    {
      key: 'compare',
      frames: f.compare,
      transition: () => slide({direction: 'from-bottom'}),
      content: (
        <AbsoluteFill style={{background: theme.secondary}}>
          <MediaLayer src={imageAt(images, 1) || imageAt(images, 0)} durationInFrames={f.compare} zoomFrom={1.15} zoomTo={1} panX={40} />
          <AbsoluteFill style={{background: `linear-gradient(to top, ${theme.secondary} 0%, ${theme.secondary}00 55%)`}} />
          <SafeArea justify="flex-end" align="center">
            {product.compareAtLabel ? (
              <div style={{color: theme.text, fontFamily: 'Helvetica Neue, Arial, sans-serif', fontSize: 60, textDecoration: 'line-through', opacity: 0.55}}>
                {product.compareAtLabel}
              </div>
            ) : null}
            <AnimatedTitle text={product.priceLabel} fontSize={132} fontWeight={900} color={theme.text} delay={6} stagger={2.5} align="center" letterSpacing={-4} />
            <div style={{color: '#ffffff', textShadow: '0 2px 14px rgba(0,0,0,0.55)', fontFamily: 'Helvetica Neue, Arial, sans-serif', fontSize: 44, fontWeight: 800, letterSpacing: 4, textTransform: 'uppercase'}}>
              {copy.subheadline}
            </div>
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'close',
      frames: f.close,
      content: (
        <AbsoluteFill style={{background: theme.primary}}>
          <SafeArea justify="center" align="center">
            <div style={{color: theme.onPrimary, fontFamily: 'Helvetica Neue, Arial, sans-serif', fontSize: 52, fontWeight: 700, marginBottom: 48, textAlign: 'center'}}>
              {product.name}
            </div>
            <CtaButton label={copy.cta} appearAt={Math.round(fps * 0.3)} background={theme.accent} color={theme.onAccent} fontSize={56} />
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

// Circular offer badge that swings in and settles with a slight rotation.
function OfferTag({priceLabel, tag, background, color}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - 8, fps, config: {damping: 10, stiffness: 120}});
  const rotate = interpolate(p, [0, 1], [-35, -8]);
  return (
    <div style={{position: 'absolute', right: 70, top: '42%', transform: `scale(${p}) rotate(${rotate}deg)`, transformOrigin: 'center'}}>
      <div
        style={{
          width: 340,
          height: 340,
          borderRadius: '50%',
          background,
          color,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'Helvetica Neue, Arial, sans-serif',
          boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
          textAlign: 'center',
        }}
      >
        <div style={{fontSize: 24, fontWeight: 800, letterSpacing: 3, textTransform: 'uppercase'}}>{tag}</div>
        <div style={{fontSize: 60, fontWeight: 900, letterSpacing: -2, lineHeight: 1}}>{priceLabel}</div>
      </div>
    </div>
  );
}
