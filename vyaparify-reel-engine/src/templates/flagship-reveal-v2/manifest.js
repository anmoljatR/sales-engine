'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'flagship-reveal-v2',
  name: 'Cinematic Product Reveal v2',
  description: 'Type-led arch opening, pull-back to the full look, and a full-width purchase card.',
  durations: [10, 15, 20],
  objectives: ['awareness', 'conversion', 'launch'],
  mediaRequirements: {minImages: 1, maxImages: 2, videosAllowed: false},
  previewAt: 0.93,
  buildCues: (seconds) => [{productIndex: 0, startSec: Math.round(seconds * 56) / 100, endSec: seconds}],
  defaultProps: defaultProps(),
};
