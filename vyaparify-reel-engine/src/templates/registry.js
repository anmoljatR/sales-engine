'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {ALLOWED_DURATIONS} = require('./shared/timing');
const {defaultCues} = require('./shared/cues');

// Node-side template registry. It reads each templates/<id>/manifest.js and
// checks the contract. Rendering (Scene.jsx) is loaded only inside the
// Remotion bundle, so this file never imports React.

const TEMPLATES_DIR = path.join(__dirname);

function loadTemplates(dir = TEMPLATES_DIR) {
  const templates = new Map();
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (!entry.isDirectory() || entry.name === 'shared') continue;
    const manifestPath = path.join(dir, entry.name, 'manifest.js');
    const scenePath = path.join(dir, entry.name, 'Scene.jsx');
    if (!fs.existsSync(manifestPath) || !fs.existsSync(scenePath)) continue;

    const manifest = require(manifestPath);
    validateManifest(manifest, entry.name);
    if (templates.has(manifest.id)) throw new Error(`Duplicate template id: ${manifest.id}`);
    templates.set(manifest.id, normalise(manifest));
  }
  return templates;
}

function validateManifest(m, folder) {
  const fail = (msg) => {
    throw new Error(`Invalid template manifest in "${folder}": ${msg}`);
  };
  if (!m || typeof m !== 'object') fail('manifest must export an object');
  if (m.id !== folder) fail(`id "${m.id}" must match folder name`);
  if (!/^[a-z0-9-]+$/.test(m.id)) fail('id must be lowercase kebab-case');
  if (typeof m.name !== 'string' || !m.name) fail('name is required');
  if (!Array.isArray(m.durations) || m.durations.length === 0) fail('durations is required');
  for (const d of m.durations) {
    if (!ALLOWED_DURATIONS.includes(d)) fail(`duration ${d} is not one of ${ALLOWED_DURATIONS.join(', ')}`);
  }
  if (!m.mediaRequirements || !Number.isInteger(m.mediaRequirements.minImages)) {
    fail('mediaRequirements.minImages is required');
  }
  if (!m.defaultProps || typeof m.defaultProps !== 'object') fail('defaultProps is required');
}

function normalise(m) {
  return {
    id: m.id,
    name: m.name,
    description: m.description || '',
    durations: [...m.durations].sort((a, b) => a - b),
    objectives: m.objectives || ['awareness', 'conversion', 'launch', 'sale'],
    mediaRequirements: {
      minImages: m.mediaRequirements.minImages,
      maxImages: m.mediaRequirements.maxImages ?? 8,
      videosAllowed: Boolean(m.mediaRequirements.videosAllowed),
    },
    // Fraction of the video used for the preview still. Templates pick a settled moment.
    previewAt: typeof m.previewAt === 'number' ? m.previewAt : 0.45,
    buildCues: typeof m.buildCues === 'function' ? m.buildCues : defaultCues,
  };
}

module.exports = {loadTemplates, validateManifest};
