'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'colour-symphony',
  name: 'Colour Symphony',
  description: 'Rhythmic colour-led collection: slat opener, one beat per real product, line-up and CTA.',
  durations: [10, 15, 20],
  objectives: ['awareness', 'conversion', 'launch'],
  mediaRequirements: {minImages: 1, maxImages: 2, videosAllowed: false},
  previewAt: 0.95,
  buildCues: (seconds) => {
    const at = (f) => Math.round((seconds * f * 100) / 450) / 100;
    return [0, 1, 2, 3, 4].map((i) => ({productIndex: i, startSec: at(54 + 54 * i), endSec: at(108 + 54 * i)}));
  },
  defaultProps: defaultProps(),
};
