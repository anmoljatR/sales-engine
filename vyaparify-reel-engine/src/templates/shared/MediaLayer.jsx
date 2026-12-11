import React from 'react';
import {AbsoluteFill, Easing, Img, OffthreadVideo, interpolate, useCurrentFrame} from 'remotion';

// Full-bleed photo or clip with a cinematic move (slow push-in plus optional pan).
// The product is shown at its real colours: no colour grading is applied here.
export function MediaLayer({
  src,
  kind = 'image',
  durationInFrames,
  zoomFrom = 1,
  zoomTo = 1.12,
  panX = 0,
  panY = 0,
  objectPosition = 'center',
  fallback = '#111111',
}) {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 0.61, 0.36, 1),
  });
  const scale = zoomFrom + (zoomTo - zoomFrom) * progress;
  const tx = panX * progress;
  const ty = panY * progress;

  if (!src) {
    return <AbsoluteFill style={{background: fallback}} />;
  }

  return (
    <AbsoluteFill style={{overflow: 'hidden', background: fallback}}>
      <AbsoluteFill style={{transform: `translate(${tx}px, ${ty}px) scale(${scale})`, transformOrigin: 'center'}}>
        {kind === 'video' ? (
          <OffthreadVideo
            src={src}
            muted
            style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition}}
          />
        ) : (
          <Img src={src} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition}} />
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

export default MediaLayer;
