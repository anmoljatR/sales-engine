'use strict';

// Layout tokens shared by every template.
// SAFE is the area kept clear of platform UI: the top band holds the
// Reels/Shorts header and the bottom band holds captions, like-buttons and
// the "Shop" / "Learn more" call-to-action bar.
module.exports = {
  SAFE: {
    top: 260,
    bottom: 440,
    left: 80,
    right: 80,
  },
  // Brand fallbacks used when a merchant does not supply a colour.
  FALLBACK_COLORS: {
    primary: '#1d1d1f',
    secondary: '#f5efe6',
    accent: '#c8102e',
    text: '#111111',
  },
};
