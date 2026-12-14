import {continueRender, delayRender} from 'remotion';
import cormorant500 from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff2';
import cormorantItalic from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-italic.woff2';
import jost400 from '@fontsource/jost/files/jost-latin-400-normal.woff2';
import jost500 from '@fontsource/jost/files/jost-latin-500-normal.woff2';
import jostExt400 from '@fontsource/jost/files/jost-latin-ext-400-normal.woff2';
import jostExt500 from '@fontsource/jost/files/jost-latin-ext-500-normal.woff2';

// Bundled fonts, so renders look identical on Windows and in the Linux image.
// The "Ext" family carries the rupee sign and is used as a fallback.
export const SERIF = "'VySerif', Georgia, serif";
export const SANS = "'VySans', 'VySansExt', Arial, sans-serif";

let requested = false;
export function loadFonts() {
  if (requested || typeof document === 'undefined') return;
  requested = true;
  const handle = delayRender('flagship fonts');
  const faces = [
    ['VySerif', cormorant500, {weight: '500'}],
    ['VySerif', cormorantItalic, {weight: '500', style: 'italic'}],
    ['VySans', jost400, {weight: '400'}],
    ['VySans', jost500, {weight: '500'}],
    ['VySansExt', jostExt400, {weight: '400'}],
    ['VySansExt', jostExt500, {weight: '500'}],
  ].map(([family, url, descriptors]) => new FontFace(family, `url(${url})`, descriptors));
  Promise.all(faces.map((face) => face.load().then((f) => document.fonts.add(f))))
    .catch((err) => console.warn('Font load failed, using fallbacks', err))
    .finally(() => continueRender(handle));
}
