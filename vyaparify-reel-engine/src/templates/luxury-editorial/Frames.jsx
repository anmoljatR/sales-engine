import React, {createContext, useContext} from 'react';
import {AbsoluteFill, Easing, Img, continueRender, delayRender, interpolate} from 'remotion';
import bodoni from '@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-opsz-normal.woff2';
import bodoniItalic from '@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-opsz-italic.woff2';
import {loadFonts, SANS} from '../shared/flagship/fonts';

// The four approved layouts. Each takes a local frame `t`; without it the frame
// renders in its settled, approved state. Scene.jsx animates them. Words and
// photographs come from the product through EditorialContext.
// The photograph is only scaled and cropped. Frames 1 and 3 place a cutout of the
// same pixels on a plain backdrop so that type can sit behind the model.

loadFonts();
if (typeof document !== 'undefined') {
  const handle = delayRender('bodoni');
  Promise.all(
    [new FontFace('Didone', `url(${bodoni})`, {weight: '400 900'}), new FontFace('Didone', `url(${bodoniItalic})`, {weight: '400 900', style: 'italic'})]
      .map((f) => f.load().then((x) => document.fonts.add(x))),
  ).then(() => continueRender(handle));
}

const DIDONE = {fontFamily: 'Didone, serif', fontOpticalSizing: 'auto', fontWeight: 400};
const IVORY = '#F3EEE6';
const INK = '#1B1210';
const SRC_W = 1023;
const SRC_H = 1537;

const abs = (style) => ({position: 'absolute', ...style});
const small = (size = 24, spacing = 8) => ({fontFamily: SANS, fontSize: size, letterSpacing: spacing, textTransform: 'uppercase', whiteSpace: 'nowrap'});
const centred = {left: 0, width: 1080, textAlign: 'center', whiteSpace: 'nowrap'};

export const EditorialContext = createContext(null);
const useEditorial = () => useContext(EditorialContext);
// Shrinks a display line only when it is longer than the approved setting allows.
const fit = (text, size, chars) => (text.length <= chars ? size : Math.floor((size * chars) / text.length));
const SETTLED = 100000;
export const ease = (t, from, to) => interpolate(t, [from, to], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.22, 1, 0.36, 1)});
const mix = (a, b, p) => a + (b - a) * p;
// Quiet entrance: a short rise with a fade. Nothing bounces or glows.
const rise = (t, at, distance = 36, length = 26) => {
  const p = ease(t, at, at + length);
  return {opacity: p, transform: `translateY(${(1 - p) * distance}px)`};
};

function Figure({x, y, scale}) {
  const {cutout} = useEditorial();
  return <Img src={cutout} style={abs({left: x, top: y, width: SRC_W * scale, height: SRC_H * scale, objectFit: 'cover'})} />;
}

// A uniform crop of the original: source point (sx, sy) lands at the box's top left.
function Crop({box, sx, sy, scale, zoom = 1}) {
  const {hero} = useEditorial();
  return (
    <div style={abs({...box, overflow: 'hidden'})}>
      <Img src={hero} style={abs({objectFit: 'cover', left: -sx * scale, top: -sy * scale, width: SRC_W * scale, height: SRC_H * scale, maxWidth: 'none', transform: `scale(${zoom})`, transformOrigin: `${sx * scale + box.width / 2}px ${sy * scale + box.height / 2}px`})} />
    </div>
  );
}

// 1. Campaign opening: masthead behind the model on a warm studio sweep.
export function Opening({t = SETTLED}) {
  const c = useEditorial();
  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg, #8C7868 0%, #A8957F 46%, #7E6A5A 100%)', color: '#FBF7F0'}}>
      <div style={abs({...centred, top: 168, ...small(34, 12), fontWeight: 500, ...rise(t, 26, 16)})}>{c.brand}</div>
      <div style={abs({...centred, top: 268, ...DIDONE, fontSize: fit(c.opening[0], 236, 9), lineHeight: 1, letterSpacing: -6, ...rise(t, -14, 50, 34)})}>{c.opening[0]}</div>
      <div style={abs({...centred, top: 484, ...DIDONE, fontStyle: 'italic', fontSize: fit(c.opening[1], 172, 11), lineHeight: 1, letterSpacing: -3, ...rise(t, 14, 50, 34)})}>{c.opening[1]}</div>
      <Figure x={52} y={536 + 56 * (1 - ease(t, -20, 110))} scale={1.04} />
    </AbsoluteFill>
  );
}

// 2. Craftsmanship: a magazine detail page. One plate bleeding right, one inset, open ivory.
export function Craft({t = SETTLED}) {
  const c = useEditorial();
  const {detail, inset} = c.framing;
  return (
    <AbsoluteFill style={{background: IVORY, color: INK}}>
      <div style={abs({left: 76, top: 190, ...small(22, 6), lineHeight: 1.9, fontWeight: 500, ...rise(t, 18, 14)})}>
        {c.brand.split(' ').map((word, i) => <div key={i}>{word}</div>)}
      </div>
      <Crop box={{left: 330, top: 0, width: 750, height: 1064}} sx={detail.x} sy={detail.y} scale={detail.scale} zoom={mix(1.07, 1, ease(t, 0, 130))} />
      {/* Inset: the coin trim at the collar. */}
      <AbsoluteFill style={rise(t, 20, 60, 30)}>
        <div style={abs({left: 76, top: 444, width: 394, height: 484, background: IVORY})} />
        <Crop box={{left: 90, top: 458, width: 366, height: 456}} sx={inset.x} sy={inset.y} scale={inset.scale} />
      </AbsoluteFill>
      <div style={abs({left: 76, top: 946, width: 240, ...DIDONE, fontVariationSettings: "'opsz' 18", fontStyle: 'italic', fontSize: 42, lineHeight: 1.2, ...rise(t, 36, 20)})}>
        {c.caption.map((line) => <div key={line}>{line}</div>)}
      </div>
      <div style={abs({left: 72, top: 1090, ...DIDONE, fontVariationSettings: "'opsz' 48", fontSize: fit(c.craft[0], 160, 10), lineHeight: 1, letterSpacing: -4, whiteSpace: 'nowrap', ...rise(t, 14, 44, 30)})}>
        {c.craft[0].split('-').map((part, i) => (
          <React.Fragment key={i}>
            {i > 0 ? <span style={{fontVariationSettings: "'opsz' 11"}}>-</span> : null}
            {part}
          </React.Fragment>
        ))}
      </div>
      <div style={abs({left: 236, top: 1238, ...DIDONE, fontStyle: 'italic', fontSize: fit(c.craft[1], 164, 11), lineHeight: 1, letterSpacing: -3, whiteSpace: 'nowrap', ...rise(t, 40, 44, 30)})}>{c.craft[1]}</div>
      <div style={abs({left: 76, top: 1448, width: 120 * ease(t, 54, 80), height: 1, background: INK})} />
      <div style={abs({left: 224, top: 1429, ...DIDONE, fontVariationSettings: "'opsz' 14", fontSize: 32, whiteSpace: 'nowrap', ...rise(t, 60, 16)})}>
        {c.craftLine}
      </div>
    </AbsoluteFill>
  );
}

// 3. Full look: ivory magazine page, oversized name layered behind the figure.
export function Showcase({t = SETTLED, figure = true}) {
  const c = useEditorial();
  const [first, ...rest] = c.colour.split(' ');
  const second = rest.join(' ');
  return (
    <AbsoluteFill style={{background: IVORY, color: INK}}>
      <div style={abs({left: 80, right: 80, top: 176, display: 'flex', justifyContent: 'space-between', ...small(22, 7), ...rise(t, 14, 12)})}>
        <span>{c.brand}</span>
        <span>{c.edition}</span>
      </div>
      <div style={abs({left: 80, right: 80, top: 224, height: 1, background: INK})} />
      <div style={abs({left: 62, top: 250, ...DIDONE, fontSize: fit(first, 408, 4), lineHeight: 1, letterSpacing: -12, whiteSpace: 'nowrap', ...rise(t, 6, 70, 34)})}>{first.toUpperCase()}</div>
      <div style={abs({left: 76, top: 612, ...DIDONE, fontStyle: 'italic', fontSize: fit(second, 236, 4), lineHeight: 1, letterSpacing: -5, ...rise(t, 18, 56, 34)})}>{second}</div>
      {figure ? <Showcase.Figure t={t} /> : null}
      <div style={abs({left: 80, top: 950, width: 250, ...DIDONE, fontVariationSettings: "'opsz' 18", fontSize: 35, lineHeight: 1.6, ...rise(t, 44, 24)})}>
        {c.features.map((line) => <div key={line}>{line}</div>)}
      </div>
    </AbsoluteFill>
  );
}

// Frame 3's figure on its own, so the Reel can keep it on top while type leaves.
Showcase.Figure = function ShowcaseFigure({t = SETTLED}) {
  return <Figure x={180} y={430 + 64 * (1 - ease(t, 0, 60))} scale={1.0} />;
};

// 4. Closing: the original setting, with the model rising out of the frame into open ivory.
export function Closing({t = SETTLED}) {
  const c = useEditorial();
  const scale = 1080 / SRC_W;
  const top = 512; // screen position of the photograph's first row
  const edge = 690; // where the original background begins
  // The figure travels from its frame 3 position, then the original setting appears behind it.
  const move = ease(t, 0, 34);
  const setting = ease(t, 30, 56);
  return (
    <AbsoluteFill style={{background: IVORY, color: INK}}>
      <div style={abs({...centred, top: 172, ...small(28, 11), fontWeight: 500, ...rise(t, 10, 16)})}>{c.brand}</div>
      <div style={abs({...centred, top: 228, ...DIDONE, fontStyle: 'italic', fontSize: fit(c.colour, 190, 9), lineHeight: 1, letterSpacing: -4, ...rise(t, 14, 44, 30)})}>{c.colour}</div>
      <div style={abs({left: 80, top: 446, width: 430, textAlign: 'right', ...DIDONE, fontVariationSettings: "'opsz' 24", fontSize: 54, lineHeight: 1.1, ...rise(t, 30, 22)})}>{c.price}</div>
      <div style={abs({left: 539, top: 446, width: 1, height: 62 * ease(t, 34, 58), background: INK})} />
      <div style={abs({left: 570, top: 446, ...DIDONE, fontVariationSettings: "'opsz' 24", fontStyle: 'italic', fontSize: fit(c.cta, 54, 15), lineHeight: 1.1, borderBottom: `2px solid ${INK}`, whiteSpace: 'nowrap', ...rise(t, 40, 22)})}>
        {c.cta}
      </div>
      <div style={abs({...centred, top: 530, fontFamily: SANS, fontSize: 24, ...rise(t, 50, 12)})}>{c.terms}</div>
      <AbsoluteFill style={{opacity: setting}}>
        <Crop box={{left: 0, top: edge, width: 1080, height: 1920 - edge}} sx={0} sy={(edge - top) / scale} scale={scale} />
      </AbsoluteFill>
      {/* The same pixels above the frame edge, so only the head breaks out. */}
      <div style={abs({left: 0, top: 0, width: 1080, height: setting < 1 ? 1920 : edge + 1, overflow: 'hidden'})}>
        <Figure x={mix(180, 0, move)} y={mix(430, top, move)} scale={mix(1, scale, move)} />
      </div>
    </AbsoluteFill>
  );
}
