'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'three-reasons',
  name: 'Three Reasons to Buy',
  description: "Three distinct verified product benefits, each with its own numbered scene, then price and CTA.",
  durations: [10, 15, 20, 30],
  objectives: ['conversion', 'awareness', 'sale'],
  mediaRequirements: {minImages: 1, maxImages: 5, videosAllowed: false},
  defaultProps: defaultProps(),
};
