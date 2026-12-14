'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'colour-collection',
  name: 'Colour and Collection',
  description: "Real collection comparison: authorised photographs and separate product IDs, prices and destinations.",
  durations: [10, 15, 20, 30],
  objectives: ['awareness', 'conversion', 'launch'],
  mediaRequirements: {minImages: 1, maxImages: 8, videosAllowed: false},
  defaultProps: defaultProps(),
};
