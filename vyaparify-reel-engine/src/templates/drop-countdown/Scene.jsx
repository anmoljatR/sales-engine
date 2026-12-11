import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {fade} from '@remotion/transitions/fade';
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

// Launch energy: a 3-2-1 countdown opens the video, then the drop title slams in.
export default function DropCountdown(props) {
  const {brand, product, media, music, voiceOver} = props;
  const {durationInFrames, fps} = useVideoConfig();
  const theme = themeFor(brand.colors);
  const copy = resolveCopy(props);
  const images = media.images;
  const clip = videoAt(media.videos, 0);

  const plan = planScenes(durationInFrames, [
    {key: 'countdown', weight: 0.14},
    {key: 'drop', weight: 0.28},
    {key: 'detail', weight: 0.3},
    {key: 'close', weight: 0.2},
  ]);
  const f = Object.fromEntries(plan.map((s) => [s.key, s.frames]));

  const scenes = [
    {
      key: 'countdown',
      frames: f.countdown,
      transition: () => fade(),
      content: (
        <AbsoluteFill style={{background: theme.primary}}>
          <MediaLayer src={imageAt(images, 0)} durationInFrames={f.countdown} zoomFrom={1.3} zoomTo={1.05} />
          <AbsoluteFill style={{background: `${theme.primary}cc`}} />
          <Countdown color={theme.onPrimary} accent={theme.accent} fps={fps} />
        </AbsoluteFill>
      ),
    },
    {
      key: 'drop',
      frames: f.drop,
      transition: () => slide({direction: 'from-right'}),
      content: (
        <AbsoluteFill>
          {clip ? (
            <MediaLayer src={clip} kind="video" durationInFrames={f.drop} zoomFrom={1} zoomTo={1.08} />
          ) : (
            <MediaLayer src={imageAt(images, 1) || imageAt(images, 0)} durationInFrames={f.drop} zoomFrom={1.25} zoomTo={1} />
          )}
          <Vignette />
          <SafeArea>
            <BrandBadge logoUrl={brand.logoUrl} businessName={brand.businessName} />
          </SafeArea>
          <SafeArea justify="flex-end">
            <div style={{color: '#ffffff', fontFamily: 'Helvetica Neue, Arial, sans-serif', fontSize: 30, fontWeight: 800, letterSpacing: 10, textTransform: 'uppercase', marginBottom: 16}}>
              {copy.tag}
            </div>
            <AnimatedTitle text={copy.headline} fontSize={150} fontWeight={900} lineHeight={0.95} letterSpacing={-4} delay={0} stagger={2} />
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'detail',
      frames: f.detail,
      transition: () => slide({direction: 'from-left'}),
      content: (
        <AbsoluteFill>
          <MediaLayer src={imageAt(images, 2) || imageAt(images, 0)} durationInFrames={f.detail} zoomFrom={1.1} zoomTo={1.3} panX={-60} />
          <Vignette strength={0.3} bottomStrength={0.6} />
          <SafeArea justify="flex-end">
            <AnimatedTitle text={(product.features && product.features[0]) || copy.fallbackSub} fontSize={70} fontWeight={700} delay={0} stagger={1} />
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'close',
      frames: f.close,
      content: (
        <AbsoluteFill style={{background: theme.accent}}>
          <SafeArea justify="center" align="center">
            <div style={{color: theme.onAccent, fontFamily: 'Helvetica Neue, Arial, sans-serif', fontSize: 60, fontWeight: 900, textTransform: 'uppercase', marginBottom: 40, textAlign: 'center'}}>
              {product.name}
            </div>
            <PriceTag priceLabel={product.priceLabel} compareAtLabel={product.compareAtLabel} background={theme.primary} color={theme.onPrimary} appearAt={Math.round(fps * 0.2)} />
            <div style={{height: 56}} />
            <CtaButton label={copy.cta} appearAt={Math.round(fps * 0.6)} background={theme.primary} color={theme.onPrimary} />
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

// 3, 2, 1 with a punchy scale-in on each beat, then "DROP" in the accent colour.
function Countdown({color, accent, fps}) {
  const frame = useCurrentFrame();
  const beat = Math.floor(frame / Math.round(fps * 0.5));
  const labels = ['3', '2', '1', 'DROP'];
  const label = labels[Math.min(beat, labels.length - 1)];
  const beatFrame = frame - beat * Math.round(fps * 0.5);
  const p = spring({frame: beatFrame, fps, config: {damping: 12, stiffness: 220}});
  const opacity = interpolate(beatFrame, [0, Math.round(fps * 0.4)], [1, 0.25], {extrapolateRight: 'clamp'});
  const isDrop = label === 'DROP';
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
      <div
        style={{
          transform: `scale(${0.6 + 0.6 * p})`,
          opacity,
          color: isDrop ? accent : color,
          fontFamily: 'Helvetica Neue, Arial, sans-serif',
          fontWeight: 900,
          fontSize: isDrop ? 260 : 420,
          letterSpacing: isDrop ? -8 : 0,
        }}
      >
        {label}
      </div>
    </AbsoluteFill>
  );
}
