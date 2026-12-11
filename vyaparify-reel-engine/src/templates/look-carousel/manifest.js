'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'look-carousel',
  name: 'Look Carousel',
  description: 'One scene per styled look, alternating slide transitions, then variant chips and a Buy Now close.',
  durations: [15, 20, 30],
  objectives: ['conversion', 'sale', 'launch'],
  mediaRequirements: {minImages: 2, maxImages: 5, videosAllowed: false},
  defaultProps: defaultProps(),
};
