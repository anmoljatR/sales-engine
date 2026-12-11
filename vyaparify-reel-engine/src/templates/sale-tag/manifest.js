'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'sale-tag',
  name: 'Sale Tag',
  description: 'Offer-led edit: a spring-in price tag over the hero shot, a struck-through compare price, and a Shop the Sale close.',
  durations: [10, 15, 20, 30],
  objectives: ['sale', 'conversion'],
  mediaRequirements: {minImages: 1, maxImages: 4, videosAllowed: false},
  previewAt: 0.62, // compare scene, after the price has settled
  defaultProps: defaultProps({
    product: {productId: 'sample', name: 'Sample Product', description: '', features: [], priceLabel: '₹999', compareAtLabel: '₹1,499', variants: []},
  }),
};
