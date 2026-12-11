import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT_SERIF, FONT_SANS, Photo, PriceLine, Brand} from '../shared';

// Facebook product post, 1:1. Also used as the WhatsApp campaign image (reused, not re-rendered).
export const config = {id: 'campaign-facebook-post', width: 1080, height: 1080};

export default function CampaignFacebookPost({brand, product, copy, image}) {
  const cream = brand.colors.secondary || '#FBF7F2';
  const ink = brand.colors.primary || '#3A2618';
  const gold = brand.colors.accent || '#B8860B';
  return (
    <AbsoluteFill style={{background: cream, fontFamily: FONT_SANS}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 560, height: 1080, overflow: 'hidden'}}>
        <Photo src={image} position="center 30%" />
      </div>
      <AbsoluteFill style={{left: 600, right: 0, width: 480, padding: '80px 60px 80px 0', justifyContent: 'space-between', color: ink}}>
        <Brand brand={brand} color={ink} size={24} />
        <div>
          <div style={{fontFamily: FONT_SERIF, fontSize: 72, lineHeight: 1.05, marginBottom: 30}}>{copy.headline}</div>
          <div style={{fontSize: 30, lineHeight: 1.4, marginBottom: 30}}>{(product.features || []).slice(0, 2).join(' · ')}</div>
          <PriceLine product={product} color={ink} size={60} />
        </div>
        <div style={{display: 'inline-block', alignSelf: 'flex-start', background: gold, color: '#FFFFFF', fontWeight: 800, fontSize: 32, padding: '18px 40px', borderRadius: 12, textTransform: 'uppercase'}}>
          {copy.cta}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
