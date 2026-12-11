import React from 'react';

// Two-zone layout: a full-bleed image occupies the top portion;
// a solid-colour panel fills the bottom for text content.
// imageHeight: fraction 0–1 of the frame height given to the image zone.
export function SplitPanel({ imageChildren, panelChildren, imageHeight = 0.62, panelBackground = '#1d1d1f' }) {
  const pct = Math.round(imageHeight * 100);
  const remPct = 100 - pct;
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ height: `${pct}%`, position: 'relative', overflow: 'hidden' }}>
        {imageChildren}
      </div>
      <div
        style={{
          height: `${remPct}%`,
          background: panelBackground,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '40px 80px',
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        {panelChildren}
      </div>
    </div>
  );
}

export default SplitPanel;
