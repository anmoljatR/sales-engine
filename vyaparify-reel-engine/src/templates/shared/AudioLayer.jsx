import React from 'react';
import {Audio, Easing, interpolate, useVideoConfig} from 'remotion';

// Background music (fade in/out) and optional voice-over.
// Music must come with a licence record; the engine rejects unlicensed tracks.
export function AudioLayer({music, voiceOver, fadeSeconds = 1.2, musicVolume = 0.35}) {
  const {durationInFrames, fps} = useVideoConfig();
  const fade = Math.round(fadeSeconds * fps);

  const musicVol = (f) =>
    interpolate(f, [0, fade, durationInFrames - fade, durationInFrames], [0, musicVolume, musicVolume, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.quad),
    });

  return (
    <>
      {music && music.url ? <Audio src={music.url} volume={musicVol} /> : null}
      {voiceOver && voiceOver.url ? <Audio src={voiceOver.url} volume={1} /> : null}
    </>
  );
}

export default AudioLayer;
