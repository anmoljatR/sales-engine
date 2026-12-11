'use strict';

const crypto = require('node:crypto');

function randomId(prefix, bytes = 12) {
  return `${prefix}_${crypto.randomBytes(bytes).toString('base64url')}`;
}

// Unique, unguessable identifiers. contentId is the sales-attribution key that
// travels with every checkout link and conversion event.
const newJobId = () => randomId('vid');
const newPreviewId = () => randomId('prv');
const newContentId = () => randomId('vpc', 9);
const newRenderToken = () => crypto.randomBytes(24).toString('base64url');
const newEventId = () => randomId('evt', 9);

function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

module.exports = {
  newJobId,
  newPreviewId,
  newContentId,
  newRenderToken,
  newEventId,
  sha256,
  safeEqual,
};
