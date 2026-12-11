import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT_SERIF, FONT_SANS, Photo, Brand} from '../shared';

// Instagram carousel, 4:5. Every slide carries the real product photo: a full look,
// two detail crops of the same photograph, and a closing look with the CTA.
export const config = {id: 'campaign-carousel', width: 1080, height: 1350};

const Caption = ({children}) => (
  <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, padding: '60px 80px 80px', background: 'linear-gradient(to top, rgba(20,12,8,0.85) 0%, rgba(20,12,8,0) 100%)', color: '#FFFFFF', fontFamily: FONT_SANS}}>
    {children}
  </div>
);

export default function CampaignCarousel({slide = 0, brand, product, copy, image, destinationText}) {
  const gold = brand.colors.accent || '#B8860B';

  if (slide === 0) {
    return (
      <AbsoluteFill>
        <Photo src={image} position="center 30%" dim={0.1} />
        <AbsoluteFill style={{background: 'linear-gradient(to top, rgba(20,12,8,0.9) 0%, rgba(20,12,8,0) 50%)'}} />
        <AbsoluteFill style={{padding: 90, justifyContent: 'space-between'}}>
          <Brand brand={brand} />
          <div>
            <div style={{fontFamily: FONT_SANS, color: gold, letterSpacing: 6, fontSize: 28, fontWeight: 700, marginBottom: 20}}>{copy.tag}</div>
            <div style={{fontFamily: FONT_SERIF, color: '#FFFFFF', fontSize: 110, lineHeight: 1.02}}>{copy.headline}</div>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }

  if (slide === 1) {
    return (
      <AbsoluteFill>
        <Photo src={image} position="center" zoom={2.3} origin="28% 22%" />
        <Caption>
          <div style={{fontFamily: FONT_SERIF, fontSize: 64, lineHeight: 1.1}}>Hand block gold foil</div>
          <div style={{fontSize: 34, marginTop: 14, opacity: 0.92}}>Bandhani diamond print, lace trim and gold coin drops</div>
        </Caption>
      </AbsoluteFill>
    );
  }

  if (slide === 2) {
    return (
      <AbsoluteFill>
        <Photo src={image} position="center 35%" zoom={1.15} origin="50% 40%" />
        <Caption>
          <div style={{fontSize: 80, fontWeight: 800, lineHeight: 1}}>{product.priceLabel}</div>
          {product.compareAtLabel ? <div style={{fontSize: 32, marginTop: 10, opacity: 0.85}}>MRP <span style={{textDecoration: 'line-through'}}>{product.compareAtLabel}</span> · Sizes S to XXL</div> : null}
          <div style={{fontSize: 30, marginTop: 14, opacity: 0.9}}>{product.xlPricing}</div>
        </Caption>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill>
      <Photo src={image} position="center 70%" zoom={1.6} origin="50% 75%" dim={0.25} />
      <AbsoluteFill style={{padding: 100, justifyContent: 'flex-end', color: '#FFFFFF', fontFamily: FONT_SANS}}>
        <div style={{fontFamily: FONT_SERIF, fontSize: 100, lineHeight: 1.02}}>Shop the shirt</div>
        <div style={{marginTop: 30, fontSize: 40, fontWeight: 700, color: gold}}>Tap the link in our bio</div>
        <div style={{marginTop: 20, fontSize: 28, opacity: 0.9}}>{destinationText}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
