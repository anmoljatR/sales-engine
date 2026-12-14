'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'luxury-editorial',
  name: 'Luxury Fashion Editorial',
  description: 'Four magazine pages: campaign opening, craft detail, full look and editorial closing.',
  durations: [20],
  objectives: ['awareness', 'conversion', 'launch'],
  mediaRequirements: {minImages: 1, maxImages: 2, videosAllowed: false},
  previewAt: 0.97,
  buildCues: () => [{productIndex: 0, startSec: 13.4, endSec: 20}],
  defaultProps: defaultProps(),
};
