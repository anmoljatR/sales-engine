// Discovers every template folder under src/templates/<id>/ that contains a
// manifest.js and a Scene.jsx. Adding a template means adding a folder; this
// file and the rest of the core never need editing.
//
// Webpack's require.context is resolved at bundle time (Remotion bundler), so
// this module is only loaded inside the Remotion bundle, never by the Node API.

const context = require.context('../templates', true, /^\.\/[^/]+\/(manifest\.js|Scene\.jsx)$/);

const byId = {};
for (const key of context.keys()) {
  const match = /^\.\/([^/]+)\/(manifest\.js|Scene\.jsx)$/.exec(key);
  if (!match) continue;
  const [, id, file] = match;
  byId[id] = byId[id] || {};
  byId[id][file] = context(key);
}

const templateModules = Object.keys(byId)
  .filter((id) => byId[id]['manifest.js'] && byId[id]['Scene.jsx'])
  .sort()
  .map((id) => ({
    manifest: byId[id]['manifest.js'],
    Scene: byId[id]['Scene.jsx'].default,
  }));

module.exports = {templateModules};
