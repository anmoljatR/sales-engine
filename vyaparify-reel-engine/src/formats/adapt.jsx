import React from 'react';
import {formatSpec} from './formats';

// The shared adaptation rules: which composition each platform gets, and its safe
// areas. A theme supplies four compositions in its own visual language:
//   Hero   - headline and picture, no price
//   Offer  - picture with name, price, terms and CTA
//   Split  - side by side, for square and landscape (offer = false drops price)
//   Detail - carousel interior page n (1 or 2)

// Price qualifiers. Compare-at prices are deliberately never included.
export function terms(product) {
  const f = product.facts || {};
  return [f.xlShort || f.xlPricing, f.dispatchShort || f.dispatch].filter(Boolean).join(' · ');
}

export const productName = (product) => product.facts?.shortName || product.name;

export function adapt({Hero, Offer, Split, Detail}) {
  return function Themed({format, slide, ...props}) {
    const {width: w, height: h} = formatSpec(format, props.templateId);
    const size = {w, h};
    const story = {...size, top: 232, bottom: 330};
    switch (format) {
      case 'instagram-post':
        return <Hero {...props} {...size} />;
      case 'instagram-carousel':
        if (slide === 0) return <Hero {...props} {...size} />;
        if (slide === 3) return <Offer {...props} {...size} />;
        return <Detail {...props} {...size} n={slide} />;
      case 'instagram-story':
        return <Offer {...props} {...story} />;
      case 'facebook-post':
      case 'pinterest-pin':
        return <Offer {...props} {...size} />;
      case 'whatsapp-creative':
        return <Split {...props} {...size} offer />;
      case 'blog-cover':
        return <Split {...props} {...size} offer={false} />;
      default:
        return null;
    }
  };
}
