'use strict';

const fsp = require('node:fs/promises');
const path = require('node:path');

const COLLECTIONS = [
  'jobs', // videos, keyed by job id
  'previews', // template previews, keyed by preview id
  'contentIds', // contentId -> jobId index for public and attribution lookups
  'products', // catalogue, keyed by "<merchantId>:<productId>"
  'merchants',
  'apiKeys', // sha256(apiKey) -> merchantId
  'idempotency', // "<merchantId>:<key>" -> jobId
  'attributionEvents', // clicks through /r/:contentId/:productId
  'conversions', // "<merchantId>:<orderId>" -> conversion
  'campaigns', // parent campaigns with their asset records
];

// Small document store with one collection per entity. Reads come from memory;
// writes are debounced and flushed atomically (write temp file, then rename).
// Replace with Postgres/Redis behind the same interface for multi-node deployments.
class JobStore {
  constructor({file = null, flushDelayMs = 50, logger = null} = {}) {
    this.file = file;
    this.flushDelayMs = flushDelayMs;
    this.logger = logger;
    this.data = Object.fromEntries(COLLECTIONS.map((c) => [c, {}]));
    this._timer = null;
    this._chain = Promise.resolve();
  }

  async load() {
    if (!this.file) return this;
    try {
      const raw = await fsp.readFile(this.file, 'utf8');
      const parsed = JSON.parse(raw);
      for (const c of COLLECTIONS) this.data[c] = parsed[c] || {};
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    return this;
  }

  get(collection, id) {
    const doc = this._coll(collection)[id];
    return doc === undefined ? null : clone(doc);
  }

  put(collection, id, doc) {
    this._coll(collection)[id] = clone(doc);
    this._schedule();
    return clone(doc);
  }

  update(collection, id, patch) {
    const current = this._coll(collection)[id];
    if (current === undefined) return null;
    const next = {...current, ...patch};
    this._coll(collection)[id] = next;
    this._schedule();
    return clone(next);
  }

  list(collection, predicate = () => true) {
    return Object.values(this._coll(collection)).filter(predicate).map(clone);
  }

  has(collection, id) {
    return Object.prototype.hasOwnProperty.call(this._coll(collection), id);
  }

  _coll(name) {
    if (!this.data[name]) throw new Error(`Unknown collection: ${name}`);
    return this.data[name];
  }

  _schedule() {
    if (!this.file) return;
    if (this._timer) return;
    this._timer = setTimeout(() => {
      this._timer = null;
      this.flush().catch((err) => this.logger?.error('db flush failed', {error: err.message}));
    }, this.flushDelayMs);
    this._timer.unref?.();
  }

  // Serialised so concurrent flushes never interleave on disk.
  flush() {
    if (!this.file) return Promise.resolve();
    this._chain = this._chain.then(() => this._writeNow());
    return this._chain;
  }

  // On Windows the rename can fail with EPERM/EBUSY while antivirus or another
  // process holds the target open. Retry with backoff; if it still fails, keep the
  // data dirty and schedule another flush so state is not silently lost.
  async _writeNow() {
    await fsp.mkdir(path.dirname(this.file), {recursive: true});
    const tmp = `${this.file}.${process.pid}.tmp`;
    await fsp.writeFile(tmp, JSON.stringify(this.data), 'utf8');
    for (let attempt = 1; ; attempt += 1) {
      try {
        await fsp.rename(tmp, this.file);
        return;
      } catch (err) {
        const retryable = ['EPERM', 'EBUSY', 'EACCES'].includes(err.code);
        if (!retryable || attempt >= 8) {
          await fsp.rm(tmp, {force: true}).catch(() => {});
          this._schedule();
          throw err;
        }
        await new Promise((r) => setTimeout(r, 50 * attempt));
      }
    }
  }

  async close() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
    await this.flush();
  }
}

function clone(v) {
  return JSON.parse(JSON.stringify(v));
}

module.exports = { JobStore, COLLECTIONS };
