'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'direct-sales',
  name: 'Direct Sales Ad',
  description: "Price-first direct response: clear offer, genuine product benefits and a purchase card without invented urgency.",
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
