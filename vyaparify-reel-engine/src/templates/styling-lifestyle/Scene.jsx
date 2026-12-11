import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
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
import {resolveCopy, truncateWords} from '../shared/copy';

// Four-act lifestyle narrative: mood opener → editorial styling context →
// isolated product hero → warm gradient close. Warmer palette and looser
// composition separate this from the structured editorial-lookbook template.
export default function StylingLifestyle(props) {
  const {brand, product, media, music, voiceOver} = props;
  const {durationInFrames, fps} = useVideoConfig();
  const theme = themeFor(brand.colors);
  const copy = resolveCopy(props);
  const images = media.images;
  const clip = videoAt(media.videos, 0);

  const plan = planScenes(durationInFrames, [
    {key: 'mood', weight: 0.3},
    {key: 'context', weight: 0.25},
    {key: 'product', weight: 0.25},
    {key: 'close', weight: 0.2},
  ]);
  const f = Object.fromEntries(plan.map((s) => [s.key, s.frames]));

  const stylingTip = (product.features && product.features[0]) || copy.fallbackSub;

  const scenes = [
    {
      key: 'mood',
      frames: f.mood,
      transition: () => fade(),
      content: (
        <AbsoluteFill>
          {clip ? (
            <MediaLayer src={clip} kind="video" durationInFrames={f.mood} zoomFrom={1} zoomTo={1.08} />
          ) : (
            <MediaLayer src={imageAt(images, 0)} durationInFrames={f.mood} zoomFrom={1.05} zoomTo={1.18} panX={-30} />
          )}
          <Vignette strength={0.3} bottomStrength={0.5} />
          <SafeArea justify="space-between">
            <BrandBadge logoUrl={brand.logoUrl} businessName={brand.businessName} />
            <div
              style={{
                color: '#ffffff',
                fontFamily: 'Helvetica Neue, Arial, sans-serif',
                fontSize: 30,
                letterSpacing: 10,
                textTransform: 'uppercase',
                opacity: 0.9,
              }}
            >
              {copy.theLook}
            </div>
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'context',
      frames: f.context,
      transition: () => slide({direction: 'from-right'}),
      content: (
        <AbsoluteFill style={{background: theme.secondary}}>
          <MediaLayer
            src={imageAt(images, 1) || imageAt(images, 0)}
            durationInFrames={f.context}
            zoomFrom={1.12}
            zoomTo={1.0}
            panY={-30}
          />
          <Vignette strength={0.15} bottomStrength={0.65} />
          <SafeArea justify="flex-end">
            <GrowRuleLifestyle color="#ffffff" />
            <div
              style={{
                color: '#ffffff',
                fontFamily: 'Helvetica Neue, Arial, sans-serif',
                fontSize: 32,
                letterSpacing: 7,
                textTransform: 'uppercase',
                marginBottom: 20,
                opacity: 0.8,
              }}
            >
              {copy.stylingTag}
            </div>
            <AnimatedTitle
              text={truncateWords(stylingTip, 80)}
              fontFamily="Georgia, serif"
              fontSize={68}
              fontWeight={400}
              lineHeight={1.15}
              delay={6}
              stagger={0.9}
            />
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'product',
      frames: f.product,
      transition: () => slide({direction: 'from-bottom'}),
      content: (
        <AbsoluteFill style={{background: '#f8f5f0'}}>
          <MediaLayer
            src={imageAt(images, 2) || imageAt(images, 0)}
            durationInFrames={f.product}
            zoomFrom={1.0}
            zoomTo={1.08}
            objectPosition="center 30%"
          />
          <Vignette strength={0.1} bottomStrength={0.4} />
          <SafeArea justify="flex-end">
            <div
              style={{
                color: '#1d1d1f',
                fontFamily: 'Helvetica Neue, Arial, sans-serif',
                fontSize: 56,
                fontWeight: 800,
                marginBottom: 12,
                letterSpacing: -1,
              }}
            >
              {product.name}
            </div>
            {product.features && product.features[1] ? (
              <div
                style={{
                  color: '#1d1d1f',
                  fontFamily: 'Georgia, serif',
                  fontSize: 36,
                  fontStyle: 'italic',
                  opacity: 0.75,
                }}
              >
                {product.features[1]}
              </div>
            ) : null}
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'close',
      frames: f.close,
      content: (
        <AbsoluteFill style={{background: theme.secondary}}>
          <MediaLayer src={imageAt(images, 0)} durationInFrames={f.close} zoomFrom={1.05} zoomTo={1.0} />
          <AbsoluteFill
            style={{
              background: `linear-gradient(160deg, ${theme.secondary}00 0%, ${theme.secondary}ee 55%)`,
            }}
          />
          <SafeArea justify="center" align="flex-start">
            <div
              style={{
                color: theme.text,
                fontFamily: 'Georgia, serif',
                fontSize: 60,
                fontWeight: 400,
                marginBottom: 36,
                lineHeight: 1.1,
              }}
            >
              {product.name}
            </div>
            <PriceTag
              priceLabel={product.priceLabel}
              compareAtLabel={product.compareAtLabel}
              background={theme.primary}
              color={theme.onPrimary}
              appearAt={Math.round(fps * 0.25)}
            />
            <div style={{height: 52}} />
            <CtaButton
              label={copy.cta}
              appearAt={Math.round(fps * 0.75)}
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

// Hairline rule that draws left-to-right, used as an editorial divider.
function GrowRuleLifestyle({color}) {
  const frame = useCurrentFrame();
  const width = interpolate(frame, [0, 20], [0, 920], {extrapolateRight: 'clamp'});
  return <div style={{width, height: 2, background: color, marginBottom: 28, opacity: 0.6}} />;
}
