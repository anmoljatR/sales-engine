'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'flagship-reveal',
  name: 'Cinematic Product Reveal (Flagship)',
  description: 'One continuous camera move: detail macro, pull-back to the full look, arch mask, price card.',
  durations: [10, 15, 20],
  objectives: ['awareness', 'conversion', 'launch'],
  mediaRequirements: {minImages: 1, maxImages: 2, videosAllowed: false},
  previewAt: 0.93,
  buildCues: (seconds) => [{productIndex: 0, startSec: Math.round(seconds * 53) / 100, endSec: seconds}],
  defaultProps: defaultProps(),
};
