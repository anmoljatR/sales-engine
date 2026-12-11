'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'colour-collection',
  name: 'Colour and Collection',
  description: 'Colour-led storytelling: animated swatch palette reveal, full-bleed hero per colourway, tiled variant array and a styled close.',
  durations: [10, 15, 20, 30],
  objectives: ['awareness', 'conversion', 'launch'],
  mediaRequirements: {minImages: 1, maxImages: 8, videosAllowed: false},
  defaultProps: defaultProps(),
};
