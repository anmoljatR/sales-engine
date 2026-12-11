import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {wipe} from '@remotion/transitions/wipe';
import {MediaLayer} from '../shared/MediaLayer';
import {AnimatedTitle} from '../shared/AnimatedTitle';
import {PriceTag} from '../shared/PriceTag';
import {CtaButton} from '../shared/CtaButton';
import {BrandBadge} from '../shared/BrandBadge';
import {SafeArea} from '../shared/SafeArea';
import {AudioLayer} from '../shared/AudioLayer';
import {Reel} from '../shared/Reel';
import {planScenes} from '../shared/timing';
import {imageAt} from '../shared/media';
import {themeFor} from '../shared/theme';
import {resolveCopy, truncateWords} from '../shared/copy';

// Magazine feel: serif type, hairline rules, and wipe transitions between "pages".
export default function EditorialLookbook(props) {
  const {brand, product, media, music, voiceOver} = props;
  const {durationInFrames, fps} = useVideoConfig();
  const theme = themeFor(brand.colors);
  const copy = resolveCopy(props);
  const images = media.images;

  const plan = planScenes(durationInFrames, [
    {key: 'cover', weight: 0.3},
    {key: 'look', weight: 0.25},
    {key: 'features', weight: 0.25},
    {key: 'close', weight: 0.2},
  ]);
  const f = Object.fromEntries(plan.map((s) => [s.key, s.frames]));

  const scenes = [
    {
      key: 'cover',
      frames: f.cover,
      transition: () => wipe({direction: 'from-left'}),
      content: (
        <AbsoluteFill style={{background: theme.secondary}}>
          <MediaLayer src={imageAt(images, 0)} durationInFrames={f.cover} zoomFrom={1} zoomTo={1.1} />
          <AbsoluteFill style={{background: 'linear-gradient(to bottom, rgba(0,0,0,0.45), rgba(0,0,0,0) 35%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.65))'}} />
          <SafeArea justify="space-between">
            <BrandBadge logoUrl={brand.logoUrl} businessName={brand.businessName} />
            <div>
              <div style={{color: '#ffffff', fontFamily: 'Helvetica Neue, Arial, sans-serif', letterSpacing: 8, fontSize: 30, textTransform: 'uppercase', marginBottom: 18}}>
                {copy.tag}
              </div>
              <AnimatedTitle text={copy.headline} fontFamily="Georgia, serif" fontSize={132} fontWeight={400} lineHeight={0.98} letterSpacing={-2} delay={6} stagger={1} />
            </div>
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'look',
      frames: f.look,
      transition: () => wipe({direction: 'from-right'}),
      content: (
        <AbsoluteFill style={{background: theme.secondary}}>
          <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: '62%', overflow: 'hidden'}}>
            <MediaLayer src={imageAt(images, 1) || imageAt(images, 0)} durationInFrames={f.look} zoomFrom={1.15} zoomTo={1} panY={30} />
          </div>
          <AbsoluteFill style={{top: '62%', background: theme.secondary, padding: '70px 80px'}}>
            <GrowRule color={theme.text} />
            <div style={{color: theme.text, fontFamily: 'Georgia, serif', fontSize: 70, lineHeight: 1.1}}>{product.name}</div>
            <div style={{color: theme.text, fontFamily: 'Helvetica Neue, Arial, sans-serif', fontSize: 34, marginTop: 24, opacity: 0.8, maxWidth: 880, lineHeight: 1.35}}>
              {product.description ? truncateWords(product.description, 140) : copy.fallbackSub}
            </div>
          </AbsoluteFill>
        </AbsoluteFill>
      ),
    },
    {
      key: 'features',
      frames: f.features,
      transition: () => wipe({direction: 'from-top'}),
      content: (
        <AbsoluteFill style={{background: theme.primary}}>
          <MediaLayer src={imageAt(images, 2) || imageAt(images, 0)} durationInFrames={f.features} zoomFrom={1.2} zoomTo={1.3} panX={-50} />
          <AbsoluteFill style={{background: `${theme.primary}b3`}} />
          <SafeArea justify="center">
            <FeatureList features={(product.features || []).slice(0, 4)} color={theme.onPrimary} accent={theme.accent} fps={fps} />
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
            <div style={{color: theme.text, fontFamily: 'Georgia, serif', fontSize: 64, marginBottom: 40, textAlign: 'center'}}>{product.name}</div>
            <PriceTag priceLabel={product.priceLabel} compareAtLabel={product.compareAtLabel} background={theme.primary} color={theme.onPrimary} appearAt={Math.round(fps * 0.2)} />
            <div style={{height: 56}} />
            <CtaButton label={copy.cta} appearAt={Math.round(fps * 0.7)} background={theme.accent} color={theme.onAccent} />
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

// Hairline rule that draws in from the left. Lives in its own component so the
// hook reads the scene's local frame, not the global timeline frame.
function GrowRule({color}) {
  const frame = useCurrentFrame();
  const width = interpolate(frame, [0, 24], [0, 920], {extrapolateRight: 'clamp'});
  return <div style={{width, height: 2, background: color, marginBottom: 40}} />;
}

// Staggered hairline + line-item reveal for the feature list.
function FeatureList({features, color, accent, fps}) {
  const frame = useCurrentFrame();
  if (features.length === 0) return null;
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 36}}>
      {features.map((text, i) => {
        const p = spring({frame: frame - i * 9, fps, config: {damping: 200}});
        return (
          <div key={`${text}-${i}`} style={{opacity: p, transform: `translateX(${(1 - p) * -40}px)`, display: 'flex', gap: 28, alignItems: 'baseline'}}>
            <span style={{color: accent, fontFamily: 'Georgia, serif', fontSize: 36}}>0{i + 1}</span>
            <span style={{color, fontFamily: 'Helvetica Neue, Arial, sans-serif', fontSize: 56, fontWeight: 600, lineHeight: 1.2}}>{text}</span>
          </div>
        );
      })}
    </div>
  );
}
