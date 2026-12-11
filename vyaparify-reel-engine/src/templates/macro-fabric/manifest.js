'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'macro-fabric',
  name: 'Macro Fabric',
  description: 'Texture-first edit: slow macro pans over weave and print detail, with clock-wipe transitions and short captions.',
  durations: [10, 15, 20, 30],
  objectives: ['awareness', 'conversion'],
  mediaRequirements: {minImages: 1, maxImages: 6, videosAllowed: true},
  defaultProps: defaultProps(),
};
