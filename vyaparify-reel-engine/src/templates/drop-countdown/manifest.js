'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'drop-countdown',
  name: 'Drop Countdown',
  description: 'High-energy launch edit: 3-2-1 countdown, "New Drop" slam title, detail cuts and a price flash close.',
  durations: [10, 15, 20, 30],
  objectives: ['launch', 'sale', 'awareness'],
  mediaRequirements: {minImages: 1, maxImages: 6, videosAllowed: true},
  previewAt: 0.3, // drop scene, before its slide-out
  defaultProps: defaultProps(),
};
