'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'three-reasons',
  name: 'Three Reasons to Buy',
  description: 'Benefit-driven edit: bold hook, numbered reason reveal for each of three selling points, then a price-and-CTA close.',
  durations: [10, 15, 20, 30],
  objectives: ['conversion', 'awareness', 'sale'],
  mediaRequirements: {minImages: 1, maxImages: 5, videosAllowed: false},
  defaultProps: defaultProps(),
};
