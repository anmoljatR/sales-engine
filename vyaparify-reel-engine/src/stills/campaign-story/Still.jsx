import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT_SERIF, FONT_SANS, Photo, PriceLine, Brand} from '../shared';

// Instagram / Facebook story, 9:16. Keeps headline and CTA clear of the top 260px and bottom 440px.
export const config = {id: 'campaign-story', width: 1080, height: 1920};

export default function CampaignStory({brand, product, copy, image, destinationText}) {
  const gold = brand.colors.accent || '#B8860B';
  const ink = brand.colors.primary || '#3A2618';
  return (
    <AbsoluteFill>
      <Photo src={image} position="center 25%" dim={0.05} />
      <AbsoluteFill style={{background: `linear-gradient(to top, ${ink}f2 0%, ${ink}00 50%)`}} />
      <AbsoluteFill style={{padding: '260px 80px 440px', justifyContent: 'space-between'}}>
        <Brand brand={brand} size={28} />
        <div>
          <div style={{fontFamily: FONT_SERIF, color: '#FFFFFF', fontSize: 104, lineHeight: 1.02, marginBottom: 36}}>{copy.headline}</div>
          <PriceLine product={product} color="#FFFFFF" size={72} />
          <div style={{marginTop: 40, display: 'inline-block', background: gold, color: '#FFFFFF', fontFamily: FONT_SANS, fontWeight: 800, fontSize: 40, padding: '22px 48px', borderRadius: 14, letterSpacing: 1, textTransform: 'uppercase'}}>
            {copy.cta}
          </div>
          <div style={{marginTop: 22, fontFamily: FONT_SANS, color: '#FFFFFF', fontSize: 26, opacity: 0.9}}>{destinationText}</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
