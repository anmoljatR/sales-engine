import React from 'react';
import {Img} from 'remotion';

// Logo and business name, placed inside the top safe area.
export function BrandBadge({logoUrl, businessName, color = '#ffffff', fadeIn = true}) {
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 20, color, fontFamily: 'Helvetica Neue, Arial, sans-serif'}}>
      {logoUrl ? (
        <div
          style={{
            width: 96,
            height: 96,
            borderRadius: 20,
            background: 'rgba(255,255,255,0.92)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <Img src={logoUrl} style={{width: '82%', height: '82%', objectFit: 'contain'}} />
        </div>
      ) : null}
      <span
        style={{
          fontSize: 34,
          fontWeight: 700,
          letterSpacing: 4,
          textTransform: 'uppercase',
          opacity: fadeIn ? 0.95 : 1,
          textShadow: '0 2px 12px rgba(0,0,0,0.35)',
        }}
      >
        {businessName}
      </span>
    </div>
  );
}

export default BrandBadge;
