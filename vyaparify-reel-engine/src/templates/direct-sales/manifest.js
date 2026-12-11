'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'direct-sales',
  name: 'Direct Sales Ad',
  description: 'High-urgency direct-response edit: punchy hook, swing-in savings badge, feature bullets and an urgent limited-time CTA.',
  durations: [10, 15, 20, 30],
  objectives: ['sale', 'conversion'],
  mediaRequirements: {minImages: 1, maxImages: 4, videosAllowed: false},
  previewAt: 0.4,
  defaultProps: defaultProps({
    product: {
      productId: 'sample',
      name: 'Sample Product',
      description: '',
      features: [],
      priceLabel: '₹999',
      compareAtLabel: '₹1,499',
      variants: [],
    },
  }),
};
