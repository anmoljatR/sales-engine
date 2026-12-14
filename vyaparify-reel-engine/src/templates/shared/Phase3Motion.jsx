import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
const ink = 'var(--phase-ink, #242019)',
  paper = 'var(--phase-paper, #FBF7F2)',
  gold = 'var(--phase-accent, #815F32)';
export const palette = {
  ink,
  paper,
  gold
};
export function CinematicPhoto({
  src,
  zoom = 1.035,
  fit = 'contain',
  position = 'center'
}) {
  const f = useCurrentFrame(),
    {
      durationInFrames
    } = useVideoConfig();
  const p = Math.min(1, f / Math.max(1, durationInFrames));
  return <div style={{
    height: '100%',
    width: '100%',
    overflow: 'hidden',
    background: paper
  }}><Img src={src} style={{
      width: '100%',
      height: '100%',
      objectFit: fit,
      objectPosition: position,
      transform: `scale(${1 + (zoom - 1) * p})`,
      transformOrigin: 'center'
    }} /></div>;
}
export function AnimatedTypography({
  children,
  size = 62,
  serif = false,
  delay = 0,
  color = ink,
  style = {}
}) {
  const f = useCurrentFrame(),
    {
      fps
    } = useVideoConfig();
  const p = spring({
    frame: f - delay,
    fps,
    config: {
      damping: 200
    }
  });
  return <div style={{
    fontFamily: serif ? 'Georgia, serif' : 'Arial, sans-serif',
    fontSize: size,
    fontWeight: serif ? 400 : 700,
    lineHeight: 1.12,
    color,
    opacity: p,
    transform: `translateY(${(1 - p) * 22}px)`,
    overflowWrap: 'break-word',
    ...style
  }}>{children}</div>;
}
export function ImageReveal({
  children,
  direction = 'left'
}) {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, 22], [100, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });
  return <div style={{
    width: '100%',
    height: '100%',
    clipPath: direction === 'left' ? `inset(0 ${p}% 0 0)` : `inset(${p}% 0 0 0)`
  }}>{children}</div>;
}
export function SplitComposition({
  photo,
  children,
  ratio = '54% 46%'
}) {
  return <div style={{
    display: 'grid',
    gridTemplateColumns: ratio,
    height: 760,
    gap: 0
  }}><div style={{
      minWidth: 0
    }}>{photo}</div><div style={{
      padding: 30,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      gap: 30,
      background: '#EEE5D9'
    }}>{children}</div></div>;
}
export function DetailCloseup({
  src
}) {
  return <div style={{
    height: 540,
    position: 'relative',
    overflow: 'hidden'
  }}><div style={{
      height: '100%',
      transform: 'scale(1.55)',
      transformOrigin: '50% 52%'
    }}><CinematicPhoto src={src} fit="cover" zoom={1.02} position="center 55%" /></div><div style={{
      position: 'absolute',
      bottom: 16,
      left: 16,
      background: paper,
      padding: '10px 16px',
      font: '24px Arial',
      color: ink
    }}>Detail crop · original photograph</div></div>;
}
export function ColourTransition({
  children
}) {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });
  return <div style={{
    background: paper,
    borderTop: `${4 + 8 * p}px solid ${gold}`,
    paddingTop: 24
  }}>{children}</div>;
}
export function ProductInformationCard({
  label,
  text,
  index
}) {
  return <div style={{
    borderTop: '1px solid #CDBEA9',
    paddingTop: 20,
    display: 'flex',
    gap: 22
  }}>{index && <div style={{
      font: '72px Georgia',
      color: gold
    }}>{index}</div>}<div><div style={{
        font: '22px Arial',
        letterSpacing: 3,
        color: gold,
        marginBottom: 12
      }}>{label}</div><AnimatedTypography size={42}>{text}</AnimatedTypography></div></div>;
}
export function BrandIntroduction({
  brand
}) {
  return <div style={{
    display: 'flex',
    alignItems: 'center',
    gap: 20,
    marginBottom: 24,
    height: 58
  }}>{brand.logoUrl && <Img src={brand.logoUrl} style={{
      width: 58,
      height: 58,
      objectFit: 'contain'
    }} />}<div style={{
      font: '26px Arial',
      letterSpacing: 3,
      color: ink
    }}>{brand.businessName}</div></div>;
}
export function PriceReveal({
  product
}) {
  return <div style={{
    display: 'flex',
    gap: 20,
    alignItems: 'baseline',
    flexWrap: 'wrap'
  }}><AnimatedTypography size={70}>{product.priceLabel}</AnimatedTypography>{product.compareAtLabel && <span style={{
      font: '30px Arial',
      textDecoration: 'line-through',
      color: '#655B50'
    }}>{product.compareAtLabel}</span>}</div>;
}
export function PurchaseCTA({
  label = 'Shop now'
}) {
  return <div style={{
    display: 'inline-flex',
    alignSelf: 'flex-start',
    background: ink,
    color: paper,
    padding: '23px 36px',
    font: 'bold 32px Arial',
    borderRadius: 8,
    marginTop: 20
  }}>{label} <span style={{
      marginLeft: 35
    }}>↗</span></div>;
}
export function Stage({
  brand,
  eyebrow,
  children
}) {
  return <AbsoluteFill style={{
    background: paper,
    '--phase-ink': brand.colors?.text || '#242019',
    '--phase-paper': brand.colors?.secondary || '#FBF7F2',
    '--phase-accent': brand.colors?.primary || '#815F32'
  }}><div style={{
      position: 'absolute',
      top: 260,
      left: 80,
      right: 80,
      bottom: 440,
      display: 'flex',
      flexDirection: 'column',
      gap: 20
    }}><BrandIntroduction brand={brand} />{eyebrow && <div style={{
        font: '22px Arial',
        letterSpacing: 4,
        textTransform: 'uppercase',
        color: gold
      }}>{eyebrow}</div>}{children}</div></AbsoluteFill>;
}
