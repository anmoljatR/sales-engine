// Discovers campaign still compositions under src/stills/<id>/Still.jsx.
// Bundle-time only (webpack require.context), like templateModules.js.
const context = require.context('../stills', true, /^\.\/[^/]+\/Still\.jsx$/);

const stillModules = context.keys().sort().map((key) => {
  const mod = context(key);
  return {config: mod.config, Component: mod.default};
});

module.exports = {stillModules};
