'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'crafted-perfection',
  name: 'Crafted to Perfection',
  description: 'Photography-led detail story: the look and its details, the print, the finishing and the complete piece.',
  durations: [15, 20],
  objectives: ['awareness', 'conversion', 'launch'],
  mediaRequirements: {minImages: 1, maxImages: 2, videosAllowed: false},
  previewAt: 0.97,
  buildCues: (seconds) => [{productIndex: 0, startSec: Math.round(seconds * 72) / 100, endSec: seconds}],
  defaultProps: defaultProps(),
};
