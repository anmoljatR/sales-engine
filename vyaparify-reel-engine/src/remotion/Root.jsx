import React from 'react';
import {Composition, Still} from 'remotion';
import {FPS, WIDTH, HEIGHT} from '../templates/shared/timing';
import {templateModules} from './templateModules';
import {stillModules} from './stillModules';

// Duration is driven by the render input (durationSeconds: 10 | 15 | 20 | 30),
// so one composition per template serves every allowed length.
function calculateMetadata({props}) {
  const seconds = Number(props.durationSeconds) || 15;
  return {
    durationInFrames: Math.round(seconds * FPS),
    fps: FPS,
    width: WIDTH,
    height: HEIGHT,
  };
}

export const RemotionRoot = () => (
  <>
    {templateModules.map(({manifest, Scene}) => (
      <Composition
        key={manifest.id}
        id={manifest.id}
        component={Scene}
        durationInFrames={Math.round(manifest.durations[0] * FPS)}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={manifest.defaultProps}
        calculateMetadata={calculateMetadata}
      />
    ))}
    {stillModules.map(({config, Component}) => (
      <Still key={config.id} id={config.id} component={Component} width={config.width} height={config.height} calculateMetadata={config.calculateMetadata} />
    ))}
  </>
);
