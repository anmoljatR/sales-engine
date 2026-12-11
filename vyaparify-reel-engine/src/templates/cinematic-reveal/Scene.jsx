import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {slide} from '@remotion/transitions/slide';
import {MediaLayer} from '../shared/MediaLayer';
import {AnimatedTitle} from '../shared/AnimatedTitle';
import {PriceTag} from '../shared/PriceTag';
import {CtaButton} from '../shared/CtaButton';
import {BrandBadge} from '../shared/BrandBadge';
import {SafeArea} from '../shared/SafeArea';
import {Vignette} from '../shared/Vignette';
import {AudioLayer} from '../shared/AudioLayer';
import {Reel} from '../shared/Reel';
import {planScenes} from '../shared/timing';
import {imageAt, videoAt} from '../shared/media';
import {themeFor} from '../shared/theme';
import {resolveCopy} from '../shared/copy';

// Four scenes: hero push-in, title reveal, macro detail pan, price end card.
export default function CinematicReveal(props) {
  const {brand, product, media, music, voiceOver} = props;
  const {durationInFrames, fps} = useVideoConfig();
  const theme = themeFor(brand.colors);
  const copy = resolveCopy(props);
  const images = media.images;
  const videos = media.videos;

  const plan = planScenes(durationInFrames, [
    {key: 'hero', weight: 0.3},
    {key: 'title', weight: 0.25},
    {key: 'detail', weight: 0.25},
    {key: 'end', weight: 0.2},
  ]);
  const frames = Object.fromEntries(plan.map((s) => [s.key, s.frames]));

  const detailSrc = videoAt(videos, 0);
  const scenes = [
    {
      key: 'hero',
      frames: frames.hero,
      transition: () => slide({direction: 'from-right'}),
      content: (
        <AbsoluteFill>
          <MediaLayer src={imageAt(images, 0)} durationInFrames={frames.hero} zoomFrom={1} zoomTo={1.18} />
          <Vignette />
          <SafeArea>
            <BrandBadge logoUrl={brand.logoUrl} businessName={brand.businessName} />
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'title',
      frames: frames.title,
      transition: () => slide({direction: 'from-bottom'}),
      content: (
        <AbsoluteFill>
          <MediaLayer
            src={imageAt(images, 1) || imageAt(images, 0)}
            durationInFrames={frames.title}
            zoomFrom={1.12}
            zoomTo={1}
            panX={-30}
          />
          <Vignette bottomStrength={0.7} />
          <SafeArea justify="flex-end">
            <AnimatedTitle text={copy.headline} fontSize={118} color="#ffffff" delay={4} stagger={1.4} />
            <div style={{marginTop: 24, color: '#ffffff', fontSize: 40, fontFamily: 'Georgia, serif', fontStyle: 'italic', opacity: 0.9}}>
              {copy.tag}
            </div>
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'detail',
      frames: frames.detail,
      transition: () => slide({direction: 'from-left'}),
      content: (
        <AbsoluteFill>
          {detailSrc ? (
            <MediaLayer src={detailSrc} kind="video" durationInFrames={frames.detail} zoomFrom={1.05} zoomTo={1.2} panX={-60} />
          ) : (
            <MediaLayer
              src={imageAt(images, 2) || imageAt(images, 0)}
              durationInFrames={frames.detail}
              zoomFrom={1.3}
              zoomTo={1.45}
              panX={80}
              panY={-40}
            />
          )}
          <Vignette strength={0.25} bottomStrength={0.6} />
          <SafeArea justify="flex-end">
            <div style={{color: '#ffffff', fontFamily: 'Georgia, serif', fontSize: 58, lineHeight: 1.2, maxWidth: 860}}>
              {(product.features && product.features[0]) || copy.fallbackSub}
            </div>
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'end',
      frames: frames.end,
      content: (
        <AbsoluteFill style={{background: theme.primary}}>
          <MediaLayer src={imageAt(images, 0)} durationInFrames={frames.end} zoomFrom={1} zoomTo={1.05} />
          <AbsoluteFill style={{background: `linear-gradient(to bottom, ${theme.primary}00 0%, ${theme.primary} 78%)`}} />
          <SafeArea justify="flex-end" align="center">
            <div style={{color: theme.onPrimary, fontFamily: 'Helvetica Neue, Arial, sans-serif', fontSize: 44, letterSpacing: 6, textTransform: 'uppercase', marginBottom: 28}}>
              {product.name}
            </div>
            <PriceTag priceLabel={product.priceLabel} compareAtLabel={product.compareAtLabel} appearAt={Math.round(fps * 0.3)} />
            <div style={{height: 48}} />
            <CtaButton label={copy.cta} appearAt={Math.round(fps * 0.8)} background={theme.accent} color={theme.onAccent} />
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
