import React, {useState} from 'react';
import {Img, continueRender, delayRender} from 'remotion';

// A photograph seen through a movable window. `frame` is the window on screen,
// `camera` is the focal point (0-1 image coordinates) and zoom. The photo is
// only ever scaled uniformly and positioned, never stretched, filtered or
// recoloured, and it always covers the window.
export function FramedCamera({src, frame, camera, style = {}, children}) {
  const [size, setSize] = useState(null);
  const [handle] = useState(() => delayRender('photo dimensions'));
  const {x, y, width, height, topRadius = 0} = frame;

  let image = {width: '100%', height: '100%', objectFit: 'cover'};
  if (size) {
    const scale = Math.max(width / size.w, height / size.h) * camera.zoom;
    const dw = size.w * scale;
    const dh = size.h * scale;
    const clamp = (v, min) => Math.min(0, Math.max(min, v));
    image = {
      position: 'absolute',
      width: dw,
      height: dh,
      maxWidth: 'none',
      left: clamp(width / 2 - camera.x * dw, width - dw),
      top: clamp(height / 2 - camera.y * dh, height - dh),
    };
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
        overflow: 'hidden',
        borderRadius: `${topRadius}px ${topRadius}px 0 0`,
        ...style,
      }}
    >
      <Img
        src={src}
        style={image}
        onLoad={(e) => {
          setSize({w: e.target.naturalWidth, h: e.target.naturalHeight});
          continueRender(handle);
        }}
      />
      {children}
    </div>
  );
}
