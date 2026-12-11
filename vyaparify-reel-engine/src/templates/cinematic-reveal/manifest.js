'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'cinematic-reveal',
  name: 'Cinematic Reveal',
  description: 'Slow push-in hero shot, word-by-word title reveal, macro detail pan and a price end card.',
  durations: [10, 15, 20, 30],
  objectives: ['awareness', 'conversion', 'launch'],
  mediaRequirements: {minImages: 2, maxImages: 6, videosAllowed: true},
  defaultProps: defaultProps(),
};
