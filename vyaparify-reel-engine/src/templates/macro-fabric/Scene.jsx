import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {clockWipe} from '@remotion/transitions/clock-wipe';
import {MediaLayer} from '../shared/MediaLayer';
import {AnimatedTitle} from '../shared/AnimatedTitle';
import {PriceTag} from '../shared/PriceTag';
import {CtaButton} from '../shared/CtaButton';
import {BrandBadge} from '../shared/BrandBadge';
import {SafeArea} from '../shared/SafeArea';
import {Vignette} from '../shared/Vignette';
import {AudioLayer} from '../shared/AudioLayer';
import {Reel} from '../shared/Reel';
import {planScenes, WIDTH, HEIGHT} from '../shared/timing';
import {imageAt, videoAt} from '../shared/media';
import {themeFor} from '../shared/theme';
import {resolveCopy} from '../shared/copy';

// Texture-first edit. Each macro shot holds on one part of the fabric so the
// weave, dye and print are the hero. Product colours are shown untouched.
export default function MacroFabric(props) {
  const {brand, product, media, music, voiceOver} = props;
  const {durationInFrames, fps} = useVideoConfig();
  const theme = themeFor(brand.colors);
  const copy = resolveCopy(props);
  const images = media.images;
  const videos = media.videos;

  const plan = planScenes(durationInFrames, [
    {key: 'weave', weight: 0.27},
    {key: 'print', weight: 0.27},
    {key: 'caption', weight: 0.26},
    {key: 'close', weight: 0.2},
  ]);
  const f = Object.fromEntries(plan.map((s) => [s.key, s.frames]));
  const clip = videoAt(videos, 0);

  const scenes = [
    {
      key: 'weave',
      frames: f.weave,
      transition: () => clockWipe({width: WIDTH, height: HEIGHT}),
      content: (
        <AbsoluteFill>
          {clip ? (
            <MediaLayer src={clip} kind="video" durationInFrames={f.weave} zoomFrom={1.35} zoomTo={1.35} panX={-120} />
          ) : (
            <MediaLayer src={imageAt(images, 0)} durationInFrames={f.weave} zoomFrom={1.6} zoomTo={1.7} panX={-160} panY={-60} />
          )}
          <Vignette strength={0.2} bottomStrength={0.3} />
          <SafeArea>
            <BrandBadge logoUrl={brand.logoUrl} businessName={brand.businessName} />
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'print',
      frames: f.print,
      transition: () => clockWipe({width: WIDTH, height: HEIGHT}),
      content: (
        <AbsoluteFill>
          <MediaLayer src={imageAt(images, 1) || imageAt(images, 0)} durationInFrames={f.print} zoomFrom={1.4} zoomTo={1.55} panX={140} panY={40} />
          <Vignette strength={0.2} bottomStrength={0.5} />
          <SafeArea justify="flex-end">
            <AnimatedTitle text={copy.headline} fontSize={104} delay={2} stagger={1} />
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'caption',
      frames: f.caption,
      transition: () => clockWipe({width: WIDTH, height: HEIGHT}),
      content: (
        <AbsoluteFill style={{background: theme.primary}}>
          <MediaLayer src={imageAt(images, 2) || imageAt(images, 0)} durationInFrames={f.caption} zoomFrom={1.25} zoomTo={1.1} />
          <AbsoluteFill style={{background: `${theme.primary}99`}} />
          <SafeArea justify="flex-end">
            <AnimatedTitle text={(product.features && product.features[0]) || copy.fallbackSub} fontSize={72} fontWeight={500} delay={0} stagger={0.8} color={theme.onPrimary} />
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
            <div style={{color: theme.onPrimary, fontFamily: 'Helvetica Neue, Arial, sans-serif', fontSize: 40, letterSpacing: 8, textTransform: 'uppercase', marginBottom: 36}}>
              {product.name}
            </div>
            <PriceTag priceLabel={product.priceLabel} compareAtLabel={product.compareAtLabel} appearAt={Math.round(fps * 0.25)} />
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
