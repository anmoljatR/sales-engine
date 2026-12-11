'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'editorial-lookbook',
  name: 'Editorial Lookbook',
  description: 'Magazine-style cover, serif headline, feature list on a solid panel and a wipe-driven price close.',
  durations: [10, 15, 20, 30],
  objectives: ['awareness', 'conversion', 'launch'],
  mediaRequirements: {minImages: 2, maxImages: 6, videosAllowed: false},
  previewAt: 0.13, // cover, after the headline has settled and before the wipe
  defaultProps: defaultProps(),
};
