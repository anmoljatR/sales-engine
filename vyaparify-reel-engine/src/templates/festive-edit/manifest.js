'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'festive-edit',
  name: 'The Festive Edit',
  description: 'Festive campaign in four arched compositions: opening, craft details, statement and offer.',
  durations: [15],
  objectives: ['awareness', 'conversion', 'launch'],
  mediaRequirements: {minImages: 1, maxImages: 2, videosAllowed: false},
  previewAt: 0.97,
  buildCues: (seconds) => [{productIndex: 0, startSec: Math.round(seconds * 74) / 100, endSec: seconds}],
  defaultProps: defaultProps(),
};
