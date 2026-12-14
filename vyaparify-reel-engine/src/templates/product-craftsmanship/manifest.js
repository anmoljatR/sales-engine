'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'product-craftsmanship',
  name: 'Product Craftsmanship',
  description: "Editorial craft story with labelled detail crops, verified product notes and a purchase card.",
  durations: [10, 15, 20, 30],
  objectives: ['awareness', 'conversion', 'launch'],
  mediaRequirements: {minImages: 1, maxImages: 6, videosAllowed: false},
  defaultProps: defaultProps(),
};
