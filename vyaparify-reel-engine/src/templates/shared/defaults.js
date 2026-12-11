'use strict';

// Base props used when a template manifest is opened in Remotion Studio.
// The engine always sends full, validated props at render time.
function defaultProps(overrides = {}) {
  return {
    durationSeconds: 15,
    contentId: 'preview',
    language: 'en',
    objective: 'conversion',
    brand: {businessName: 'Your Brand', logoUrl: null, colors: {}},
    product: {
      productId: 'sample',
      name: 'Sample Product',
      description: '',
      features: [],
      priceLabel: '₹0',
      compareAtLabel: null,
      variants: [],
    },
    media: {images: [], videos: []},
    copy: {},
    music: null,
    voiceOver: null,
    ...overrides,
  };
}

module.exports = { defaultProps };
