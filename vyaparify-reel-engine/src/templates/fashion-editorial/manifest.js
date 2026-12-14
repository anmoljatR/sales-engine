'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'fashion-editorial',
  name: 'Fashion Editorial',
  description: 'Magazine story: cover, two-column spread, pull-quote portrait and a shoppable back page.',
  durations: [10, 15, 20],
  objectives: ['awareness', 'conversion', 'launch'],
  mediaRequirements: {minImages: 1, maxImages: 2, videosAllowed: false},
  previewAt: 0.1,
  buildCues: (seconds) => [{productIndex: 0, startSec: Math.round(seconds * 69) / 100, endSec: seconds}],
  defaultProps: defaultProps(),
};
