import React, {useState} from 'react';
import {Img, continueRender, delayRender} from 'remotion';

// Building blocks for static formats. Photographs are only scaled and cropped.

export const abs = (style) => ({position: 'absolute', ...style});

// Shrinks a line only when it is longer than the design allows for.
export const fit = (text = '', size, chars) => (text.length <= chars ? size : Math.floor((size * chars) / text.length));

// Shows a region of a 1023 x 1537 photograph so that it covers the box, centred.
export function Region({src, box, region}) {
  const scale = Math.max(box.width / region.w, box.height / region.h);
  const width = 1023 * scale;
  const height = 1537 * scale;
  const clamp = (v, min) => Math.min(0, Math.max(min, v));
  const left = clamp(box.width / 2 - (region.x + region.w / 2) * scale, box.width - width);
  const top = clamp(box.height / 2 - (region.y + region.h / 2) * scale, box.height - height);
  return (
    <div style={abs({...box, overflow: 'hidden'})}>
      <Img src={src} style={abs({left, top, width, height, maxWidth: 'none', objectFit: 'cover'})} />
    </div>
  );
}

// A transparent cutout standing on the bottom edge of its box.
export function Standing({src, box}) {
  const [handle] = useState(() => delayRender('cutout'));
  return (
    <div style={abs({...box, overflow: 'hidden'})}>
      <Img src={src} onLoad={() => continueRender(handle)} style={abs({left: 0, bottom: 0, width: box.width, height: box.height, objectFit: 'cover', objectPosition: 'top'})} />
    </div>
  );
}

// The whole garment, head to hem: a wide box is narrowed and centred, never cropped.
const WHOLE = {x: 0, y: 25, w: 1023, h: 1250};
export const wholeWidth = (height, max) => Math.min(max, (height * WHOLE.w) / WHOLE.h);
export function Whole({src, box}) {
  const width = wholeWidth(box.height, box.width);
  return <Region src={src} box={{...box, width, left: box.left + (box.width - width) / 2}} region={WHOLE} />;
}
