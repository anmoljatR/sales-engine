import React from 'react';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {TRANSITION_FRAMES} from './timing';

// Joins scenes with real cross-transitions.
// Each scene: {frames, content, transition?}. `transition` is the presentation used
// to leave that scene (ignored for the last scene). Defaults to a fade.
export function Reel({scenes, transitionFrames = TRANSITION_FRAMES}) {
  const items = [];
  scenes.forEach((scene, i) => {
    items.push(
      <TransitionSeries.Sequence key={`scene-${scene.key || i}`} durationInFrames={scene.frames}>
        {scene.content}
      </TransitionSeries.Sequence>,
    );
    if (i < scenes.length - 1) {
      items.push(
        <TransitionSeries.Transition
          key={`transition-${scene.key || i}`}
          presentation={scene.transition ? scene.transition() : fade()}
          timing={linearTiming({durationInFrames: transitionFrames})}
        />,
      );
    }
  });
  return <TransitionSeries>{items}</TransitionSeries>;
}

export default Reel;
