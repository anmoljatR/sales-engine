import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {slide} from '@remotion/transitions/slide';
import {wipe} from '@remotion/transitions/wipe';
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
import {themeFor} from '../shared/theme';
import {resolveCopy} from '../shared/copy';

// One scene per look (up to 4), then a variant/price close.
// Looks alternate between slide-left and slide-right transitions.
export default function LookCarousel(props) {
  const {brand, product, media, music, voiceOver} = props;
  const {durationInFrames, fps} = useVideoConfig();
  const theme = themeFor(brand.colors);
  const copy = resolveCopy(props);

  const looks = media.images.slice(0, 4);
  const lookCount = Math.max(1, looks.length);
  const plan = planScenes(
    durationInFrames,
    [...Array.from({length: lookCount}, (_, i) => ({key: `look-${i}`, weight: 1})), {key: 'close', weight: 1.2}],
  );

  const lookScenes = looks.length
    ? looks.map((img, i) => ({
        key: `look-${i}`,
        frames: plan[i].frames,
        transition: () => (i % 2 === 0 ? slide({direction: 'from-right'}) : wipe({direction: 'from-bottom'})),
        content: (
          <AbsoluteFill>
            <MediaLayer src={img.url} durationInFrames={plan[i].frames} zoomFrom={1.08} zoomTo={1.2} panX={i % 2 === 0 ? -40 : 40} />
            <Vignette />
            <SafeArea justify="space-between">
              <BrandBadge logoUrl={brand.logoUrl} businessName={brand.businessName} />
              <AnimatedTitle text={`Look ${String(i + 1).padStart(2, '0')}`} fontSize={80} fontWeight={700} delay={3} stagger={1.5} />
            </SafeArea>
          </AbsoluteFill>
        ),
      }))
    : [
        {
          key: 'look-0',
          frames: plan[0].frames,
          content: <AbsoluteFill style={{background: theme.primary}} />,
        },
      ];

  const closeFrames = plan[plan.length - 1].frames;
  const variants = (product.variants || []).filter((v) => v.available !== false).slice(0, 6);

  const scenes = [
    ...lookScenes,
    {
      key: 'close',
      frames: closeFrames,
      content: (
        <AbsoluteFill style={{background: theme.secondary}}>
          <SafeArea justify="center" align="center">
            <div style={{color: theme.text, fontFamily: 'Helvetica Neue, Arial, sans-serif', fontSize: 58, fontWeight: 800, textAlign: 'center', marginBottom: 36}}>
              {product.name}
            </div>
            <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 16, marginBottom: 48, maxWidth: 860}}>
              {variants.map((v, i) => (
                <VariantChip key={v.id} label={v.label} color={theme.text} border={theme.text} delay={Math.round(fps * 0.2) + i * 4} fps={fps} />
              ))}
            </div>
            <PriceTag priceLabel={product.priceLabel} compareAtLabel={product.compareAtLabel} background={theme.primary} color={theme.onPrimary} appearAt={Math.round(fps * 0.4)} />
            <div style={{height: 52}} />
            <CtaButton label={copy.cta} appearAt={Math.round(fps * 0.9)} background={theme.accent} color={theme.onAccent} />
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

function VariantChip({label, color, border, delay, fps}) {
  return (
    <AnimatedTitle
      text={label}
      fontSize={40}
      fontWeight={700}
      color={color}
      delay={delay}
      stagger={0.6}
      align="center"
      style={{border: `3px solid ${border}`, borderRadius: 999, padding: '12px 30px', lineHeight: 1.2}}
    />
  );
}
