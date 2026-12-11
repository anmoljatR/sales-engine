'use strict';

// Object keys are relative paths made of safe segments only (no traversal, no
// absolute paths). Every adapter calls this before touching the filesystem or network.
const KEY_PATTERN = /^[A-Za-z0-9_-]+(\/[A-Za-z0-9_.-]+)*$/;

function assertSafeKey(key) {
  if (typeof key !== 'string' || !KEY_PATTERN.test(key) || key.split('/').some((s) => s === '..')) {
    throw new Error(`Unsafe storage key: ${key}`);
  }
  return key;
}

module.exports = {assertSafeKey, KEY_PATTERN};
