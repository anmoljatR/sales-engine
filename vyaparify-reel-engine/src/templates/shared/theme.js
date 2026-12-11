'use strict';

const { FALLBACK_COLORS } = require('./tokens');

// Colours from the merchant brand kit. Product photography is never filtered;
// these values only drive typography, overlays and buttons.
function themeFor(colors = {}) {
  const palette = { ...FALLBACK_COLORS, ...stripEmpty(colors) };
  return {
    ...palette,
    onPrimary: contrastText(palette.primary),
    onAccent: contrastText(palette.accent),
    onSecondary: contrastText(palette.secondary),
  };
}

function stripEmpty(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => typeof v === 'string' && v.length > 0));
}

// WCAG-style relative luminance; returns a readable text colour for a background.
function contrastText(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#ffffff';
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return lum > 0.45 ? '#111111' : '#ffffff';
}

module.exports = { themeFor, contrastText };
