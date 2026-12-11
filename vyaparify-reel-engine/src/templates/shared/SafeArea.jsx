import React from 'react';
import {AbsoluteFill} from 'remotion';
import {SAFE} from './tokens';

// Places children inside the Instagram/YouTube safe area so platform
// overlays never cover headlines, prices or the CTA.
export function SafeArea({children, style = {}, justify = 'flex-start', align = 'stretch'}) {
  return (
    <AbsoluteFill
      style={{
        paddingTop: SAFE.top,
        paddingBottom: SAFE.bottom,
        paddingLeft: SAFE.left,
        paddingRight: SAFE.right,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: justify,
        alignItems: align,
        ...style,
      }}
    >
      {children}
    </AbsoluteFill>
  );
}

export default SafeArea;
