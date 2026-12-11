import React from 'react';
import {AbsoluteFill, Img} from 'remotion';

// Shared pieces for campaign still images. Product photos are shown unfiltered;
// text sits on a dark gradient only where needed, so the garment colour is kept.
export const FONT_SERIF = 'Playfair Display, Georgia, serif';
export const FONT_SANS = 'Inter, Helvetica Neue, Arial, sans-serif';

// zoom > 1 crops into the original photo (detail shots); the product is never recoloured.
export function Photo({src, position = 'center', dim = 0, zoom = 1, origin = 'center'}) {
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#2A1A11'}}>
      {src ? <Img src={src} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: position, transform: 'scale(' + zoom + ')', transformOrigin: origin}} /> : null}
      {dim > 0 ? <AbsoluteFill style={{background: `rgba(20,12,8,${dim})`}} /> : null}
    </AbsoluteFill>
  );
}

export function PriceLine({product, color = '#FFFFFF', size = 56}) {
  return (
    <div style={{fontFamily: FONT_SANS, color}}>
      <div style={{fontSize: size, fontWeight: 700}}>{product.priceLabel}</div>
      {product.compareAtLabel ? (
        <div style={{fontSize: Math.round(size * 0.45), opacity: 0.8, marginTop: 6}}>
          MRP <span style={{textDecoration: 'line-through'}}>{product.compareAtLabel}</span>
        </div>
      ) : null}
    </div>
  );
}

export function Brand({brand, color = '#FFFFFF', size = 30}) {
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 16, fontFamily: FONT_SANS, color}}>
      {brand.logoUrl ? <Img src={brand.logoUrl} style={{width: size * 2.6, height: size * 2.6, objectFit: 'contain', borderRadius: 10, background: '#fff'}} /> : null}
      <div style={{fontSize: size, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase'}}>{brand.businessName}</div>
    </div>
  );
}
