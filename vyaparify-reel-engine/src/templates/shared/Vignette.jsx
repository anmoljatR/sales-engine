import React from 'react';
import {AbsoluteFill} from 'remotion';

// Edge darkening plus a soft bottom gradient so overlaid text stays legible.
// It sits over the frame edges only and leaves the centre of the photo untouched.
export function Vignette({strength = 0.4, bottomStrength = 0.55}) {
  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,${strength}) 100%),
          linear-gradient(to top, rgba(0,0,0,${bottomStrength}) 0%, rgba(0,0,0,0) 40%)`,
      }}
    />
  );
}

export default Vignette;
