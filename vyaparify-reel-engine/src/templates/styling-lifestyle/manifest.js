'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'styling-lifestyle',
  name: 'Styling and Lifestyle',
  description: "Magazine-style model portrait, factual styling notes and shop-the-look close.",
  durations: [10, 15, 20, 30],
  objectives: ['awareness', 'conversion', 'launch'],
  mediaRequirements: {minImages: 1, maxImages: 6, videosAllowed: true},
  defaultProps: defaultProps(),
};
