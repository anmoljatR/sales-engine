'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'product-craftsmanship',
  name: 'Product Craftsmanship',
  description: 'Artisan-led storytelling: heritage hero shot, extreme macro material detail, craft feature panel and a clean end card.',
  durations: [10, 15, 20, 30],
  objectives: ['awareness', 'conversion', 'launch'],
  mediaRequirements: {minImages: 1, maxImages: 6, videosAllowed: false},
  defaultProps: defaultProps(),
};
