'use strict';

// Shared timing helpers. Pure CommonJS so both the Remotion bundle (webpack)
// and the Node.js engine (validation, duration checks) can use them.

const FPS = 30;
const WIDTH = 1080;
const HEIGHT = 1920;
const ALLOWED_DURATIONS = [10, 15, 20, 30];
const TRANSITION_FRAMES = 15; // 0.5s cross-transition

function secondsToFrames(seconds, fps = FPS) {
  return Math.round(seconds * fps);
}

/**
 * Split `totalFrames` across scenes that are joined by transitions.
 *
 * With @remotion/transitions, the timeline length is
 *   sum(sequence frames) - (number of transitions) * transitionFrames
 * so the sequences must sum to totalFrames + overlap.
 *
 * @param {number} totalFrames
 * @param {Array<{key: string, weight: number}>} scenes
 * @param {number} transitionFrames
 * @returns {Array<{key: string, frames: number}>}
 */
function planScenes(totalFrames, scenes, transitionFrames = TRANSITION_FRAMES) {
  if (!Array.isArray(scenes) || scenes.length === 0) {
    throw new Error('planScenes: at least one scene is required');
  }
  const n = scenes.length;
  const overlap = (n - 1) * transitionFrames;
  const budget = totalFrames + overlap;
  const weightSum = scenes.reduce((acc, s) => acc + s.weight, 0);

  const frames = scenes.map((s) => Math.floor((budget * s.weight) / weightSum));
  let remainder = budget - frames.reduce((a, b) => a + b, 0);
  for (let i = 0; remainder > 0; i = (i + 1) % n, remainder -= 1) {
    frames[i] += 1;
  }

  const minFrames = transitionFrames + 1;
  frames.forEach((f, i) => {
    if (f < minFrames) {
      throw new Error(`planScenes: scene "${scenes[i].key}" has ${f} frames, needs at least ${minFrames}`);
    }
  });

  return scenes.map((s, i) => ({ key: s.key, frames: frames[i] }));
}

module.exports = {
  FPS,
  WIDTH,
  HEIGHT,
  ALLOWED_DURATIONS,
  TRANSITION_FRAMES,
  secondsToFrames,
  planScenes,
};
