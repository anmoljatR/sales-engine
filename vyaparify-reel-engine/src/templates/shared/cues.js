'use strict';

// Default shoppable-product cue windows, in seconds of video time.
// A cue tells the web player when to show a product card. Templates can
// override this by exporting `buildCues` from their manifest.
function defaultCues(durationSeconds) {
  const start = durationSeconds * 0.25;
  const end = durationSeconds * 0.9;
  return [{ productIndex: 0, startSec: round(start), endSec: round(end) }];
}

function round(n) {
  return Math.round(n * 100) / 100;
}

module.exports = { defaultCues };
