'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'lifestyle-edit',
  name: 'The Lifestyle Edit',
  description: 'Lifestyle story in four compositions: hook collage, personal style, feature pointers and shop the look.',
  durations: [15],
  objectives: ['awareness', 'conversion', 'launch'],
  mediaRequirements: {minImages: 1, maxImages: 2, videosAllowed: false},
  previewAt: 0.97,
  buildCues: (seconds) => [{productIndex: 0, startSec: Math.round(seconds * 74) / 100, endSec: seconds}],
  defaultProps: defaultProps(),
};
