import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {Closing, Craft, EditorialContext, Opening, Showcase, ease} from './Frames';

// 20 s at 30 fps, silent: the approved 19 s timeline plus one second of final hold. Each page turns into the next like a magazine:
// craft slides up over the opening, the showcase slides in from the right, and the
// figure then carries through into the closing page.
const CRAFT = 132;
const SHOWCASE = 270;
const CLOSING = 402;
const TURN = 22;

const turn = (frame, at) => interpolate(frame, [at, at + TURN], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.7, 0, 0.2, 1)});

const DEFAULT_FRAMING = {detail: {x: 300, y: 585, scale: 1.56}, inset: {x: 322, y: 425, scale: 1.55}};
const list = (value) => (value || '').split('|').map((v) => v.trim()).filter(Boolean);

export function content({brand, product, media, copy = {}}) {
  const facts = product.facts || {};
  const custom = copy.headline && copy.headline !== product.name ? copy.headline : null;
  const [first, ...rest] = (custom || facts.openingLine || '').split(' ');
  const craft = list(facts.craftHeadline);
  return {
    hero: media.images[0]?.url,
    cutout: media.cutout?.url,
    framing: {...DEFAULT_FRAMING, ...(product.framing || {})},
    brand: brand.businessName,
    opening: [first, rest.join(' ')],
    craft: [craft[0] || '', craft[1] || ''],
    caption: list(facts.detailCaption),
    craftLine: facts.craftLine || '',
    colour: facts.colourName || '',
    edition: facts.editionTitle || '',
    features: list(facts.shortFeatures),
    price: product.priceLabel,
    cta: copy.cta || 'Shop now',
    terms: [facts.xlShort || facts.xlPricing, facts.dispatchShort || facts.dispatch].filter(Boolean).join(' \u00b7 '),
  };
}

export default function LuxuryEditorial(props) {
  return (
    <EditorialContext.Provider value={content(props)}>
      <Reel />
    </EditorialContext.Provider>
  );
}

function Reel() {
  const f = useCurrentFrame();
  const toCraft = turn(f, CRAFT);
  const toShowcase = turn(f, SHOWCASE);
  // Frame 3 type leaves just before the figure starts to travel.
  const leaving = ease(f, CLOSING - 12, CLOSING);
  return (
    <AbsoluteFill style={{background: '#F3EEE6'}}>
      {f < CRAFT + TURN ? (
        <AbsoluteFill style={{transform: `translateY(${-240 * toCraft}px)`}}>
          <Opening t={f} />
        </AbsoluteFill>
      ) : null}
      {f >= CRAFT && f < SHOWCASE + TURN ? (
        <AbsoluteFill style={{transform: `translate(${-260 * toShowcase}px, ${1920 * (1 - toCraft)}px)`}}>
          <Craft t={f - CRAFT} />
        </AbsoluteFill>
      ) : null}
      {f >= SHOWCASE && f < CLOSING ? (
        <AbsoluteFill style={{transform: `translateX(${1080 * (1 - toShowcase)}px)`}}>
          <Showcase t={f - SHOWCASE} figure={false} />
          {/* Type fades; the figure stays put for the hand-over. */}
          <AbsoluteFill style={{background: '#F3EEE6', opacity: leaving}} />
          <ShowcaseFigure t={f - SHOWCASE} />
        </AbsoluteFill>
      ) : null}
      {f >= CLOSING ? <Closing t={f - CLOSING} /> : null}
    </AbsoluteFill>
  );
}

// The figure is drawn above the fading type so it never dims.
function ShowcaseFigure({t}) {
  return (
    <AbsoluteFill style={{clipPath: 'inset(0)'}}>
      <Showcase.Figure t={t} />
    </AbsoluteFill>
  );
}
