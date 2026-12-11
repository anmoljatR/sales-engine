import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT_SERIF, FONT_SANS, Photo, PriceLine, Brand} from '../shared';

// Pinterest pin, 2:3. Title and price sit in the lower third over a soft gradient.
export const config = {id: 'campaign-pinterest-pin', width: 1000, height: 1500};

export default function CampaignPinterestPin({brand, product, copy, image}) {
  const ink = brand.colors.primary || '#3A2618';
  return (
    <AbsoluteFill>
      <Photo src={image} position="center 25%" />
      <AbsoluteFill style={{background: `linear-gradient(to top, ${ink}f5 0%, ${ink}00 55%)`}} />
      <AbsoluteFill style={{padding: 70, justifyContent: 'flex-end', color: '#FFFFFF', fontFamily: FONT_SANS}}>
        <Brand brand={brand} size={22} />
        <div style={{fontFamily: FONT_SERIF, fontSize: 92, lineHeight: 1.02, margin: '24px 0 30px'}}>{product.name}</div>
        <PriceLine product={product} color="#FFFFFF" size={54} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
