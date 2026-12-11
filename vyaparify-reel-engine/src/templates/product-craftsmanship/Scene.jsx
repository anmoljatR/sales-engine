import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {fade} from '@remotion/transitions/fade';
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
import {SplitPanel} from '../shared/SplitPanel';
import {planScenes} from '../shared/timing';
import {imageAt} from '../shared/media';
import {themeFor} from '../shared/theme';
import {resolveCopy} from '../shared/copy';

// Artisan story: heritage hero → extreme-macro material detail → craft feature panel → end card.
// Serif typography and warm earthy overlays distinguish this from the sans-serif cinematic-reveal.
export default function ProductCraftsmanship(props) {
  const {brand, product, media, music, voiceOver} = props;
  const {durationInFrames, fps} = useVideoConfig();
  const theme = themeFor(brand.colors);
  const copy = resolveCopy(props);
  const images = media.images;
  const features = (product.features || []).slice(0, 4);

  const plan = planScenes(durationInFrames, [
    {key: 'heritage', weight: 0.3},
    {key: 'material', weight: 0.25},
    {key: 'features', weight: 0.25},
    {key: 'end', weight: 0.2},
  ]);
  const f = Object.fromEntries(plan.map((s) => [s.key, s.frames]));

  const scenes = [
    {
      key: 'heritage',
      frames: f.heritage,
      transition: () => fade(),
      content: (
        <AbsoluteFill>
          <MediaLayer src={imageAt(images, 0)} durationInFrames={f.heritage} zoomFrom={1} zoomTo={1.1} />
          <Vignette strength={0.4} bottomStrength={0.7} />
          <SafeArea justify="space-between">
            <BrandBadge logoUrl={brand.logoUrl} businessName={brand.businessName} />
            <div>
              <div
                style={{
                  color: '#d4b896',
                  fontFamily: 'Georgia, serif',
                  fontSize: 32,
                  letterSpacing: 6,
                  textTransform: 'uppercase',
                  marginBottom: 18,
                }}
              >
                {copy.craftTag}
              </div>
              <AnimatedTitle
                text={product.name}
                fontFamily="Georgia, serif"
                fontSize={110}
                fontWeight={400}
                lineHeight={1}
                letterSpacing={-1}
                delay={6}
                stagger={1.2}
              />
            </div>
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'material',
      frames: f.material,
      transition: () => slide({direction: 'from-right'}),
      content: (
        <AbsoluteFill>
          <MediaLayer
            src={imageAt(images, 1) || imageAt(images, 0)}
            durationInFrames={f.material}
            zoomFrom={1.75}
            zoomTo={2.05}
            panX={-100}
            panY={50}
          />
          <Vignette strength={0.5} bottomStrength={0.65} />
          <SafeArea justify="flex-end">
            <div
              style={{
                color: '#d4b896',
                fontFamily: 'Georgia, serif',
                fontSize: 34,
                fontStyle: 'italic',
                letterSpacing: 2,
                marginBottom: 20,
              }}
            >
              {copy.materialDetail}
            </div>
            <div
              style={{
                color: '#ffffff',
                fontFamily: 'Georgia, serif',
                fontSize: 66,
                fontWeight: 400,
                lineHeight: 1.18,
                maxWidth: 860,
              }}
            >
              {features[0] || copy.fallbackSub}
            </div>
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'features',
      frames: f.features,
      transition: () => wipe({direction: 'from-left'}),
      content: (
        <SplitPanel
          imageHeight={0.6}
          panelBackground={theme.primary}
          imageChildren={
            <MediaLayer
              src={imageAt(images, 2) || imageAt(images, 0)}
              durationInFrames={f.features}
              zoomFrom={1.1}
              zoomTo={1.0}
              panX={40}
            />
          }
          panelChildren={
            features.length > 1 ? (
              <CraftFeatureList features={features.slice(1)} color={theme.onPrimary} accent={theme.accent} fps={fps} />
            ) : (
              <div
                style={{
                  color: theme.onPrimary,
                  fontFamily: 'Georgia, serif',
                  fontSize: 56,
                  lineHeight: 1.3,
                  fontStyle: 'italic',
                }}
              >
                {copy.craft}
              </div>
            )
          }
        />
      ),
    },
    {
      key: 'end',
      frames: f.end,
      content: (
        <AbsoluteFill style={{background: theme.secondary}}>
          <MediaLayer src={imageAt(images, 0)} durationInFrames={f.end} zoomFrom={1.05} zoomTo={1.0} />
          <AbsoluteFill
            style={{
              background: `linear-gradient(to bottom, ${theme.secondary}00 0%, ${theme.secondary} 68%)`,
            }}
          />
          <SafeArea justify="flex-end" align="center">
            <div
              style={{
                color: theme.text,
                fontFamily: 'Georgia, serif',
                fontSize: 56,
                fontWeight: 400,
                marginBottom: 36,
                textAlign: 'center',
              }}
            >
              {product.name}
            </div>
            <PriceTag
              priceLabel={product.priceLabel}
              compareAtLabel={product.compareAtLabel}
              background={theme.primary}
              color={theme.onPrimary}
              appearAt={Math.round(fps * 0.3)}
            />
            <div style={{height: 52}} />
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

// Staggered craft-feature list with thin serif numbering.
function CraftFeatureList({features, color, accent, fps}) {
  const frame = useCurrentFrame();
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 28}}>
      {features.map((text, i) => {
        const p = spring({frame: frame - i * 8, fps, config: {damping: 200}});
        return (
          <div
            key={`${text}-${i}`}
            style={{opacity: p, transform: `translateX(${(1 - p) * -40}px)`, display: 'flex', gap: 24, alignItems: 'flex-start'}}
          >
            <span style={{color: accent, fontFamily: 'Georgia, serif', fontSize: 32, flexShrink: 0, marginTop: 4}}>
              {String(i + 1).padStart(2, '0')}
            </span>
            <span
              style={{color, fontFamily: 'Helvetica Neue, Arial, sans-serif', fontSize: 44, fontWeight: 500, lineHeight: 1.3}}
            >
              {text}
            </span>
          </div>
        );
      })}
    </div>
  );
}
