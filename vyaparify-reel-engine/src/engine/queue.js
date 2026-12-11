'use strict';

// In-process job queue with bounded concurrency and delayed (retry) scheduling.
// Work is identified by string ids; the handler looks up the record in the store.
// A Redis/BullMQ queue can implement the same enqueue/start/stop surface.
class JobQueue {
  constructor({concurrency = 2, handler, logger = null, setTimer = setTimeout, clearTimer = clearTimeout}) {
    if (typeof handler !== 'function') throw new Error('JobQueue requires a handler');
    this.concurrency = Math.max(1, concurrency);
    this.handler = handler;
    this.logger = logger;
    this.setTimer = setTimer;
    this.clearTimer = clearTimer;
    this.ready = [];
    this.queued = new Set();
    this.delayed = new Map(); // id -> timer
    this.active = new Set();
    this.afterActive = new Map(); // id -> delayMs, for re-enqueues requested while running
    this.running = false;
    this._idle = null;
  }

  start() {
    this.running = true;
    this._pump();
    return this;
  }

  // Stops accepting pumps and waits for in-flight work to finish.
  async stop() {
    this.running = false;
    for (const timer of this.delayed.values()) this.clearTimer(timer);
    this.delayed.clear();
    if (this.active.size > 0) {
      await new Promise((resolve) => {
        this._idle = resolve;
      });
    }
  }

  // rerunIfActive: when the id is running right now (a retry scheduled by its own
  // handler), hold it and schedule it once that run finishes. Without the flag,
  // enqueueing a running id is a no-op.
  enqueue(id, {delayMs = 0, rerunIfActive = false} = {}) {
    if (this.active.has(id)) {
      if (!rerunIfActive || this.afterActive.has(id)) return false;
      this.afterActive.set(id, delayMs);
      return true;
    }
    if (this.queued.has(id) || this.delayed.has(id)) return false;
    if (delayMs > 0) {
      const timer = this.setTimer(() => {
        this.delayed.delete(id);
        this._push(id);
      }, delayMs);
      timer?.unref?.();
      this.delayed.set(id, timer);
      return true;
    }
    this._push(id);
    return true;
  }

  // Ids waiting in memory (ready or delayed). Useful for health checks.
  depth() {
    return this.ready.length + this.delayed.size;
  }

  stats() {
    return {
      concurrency: this.concurrency,
      active: this.active.size,
      ready: this.ready.length,
      delayed: this.delayed.size,
    };
  }

  _push(id) {
    this.queued.add(id);
    this.ready.push(id);
    this._pump();
  }

  _pump() {
    while (this.running && this.active.size < this.concurrency && this.ready.length > 0) {
      const id = this.ready.shift();
      this.queued.delete(id);
      this.active.add(id);
      this._run(id);
    }
  }

  async _run(id) {
    try {
      await this.handler(id);
    } catch (err) {
      // The handler is expected to record its own failures. This is a last-resort log.
      this.logger?.error('queue handler crashed', {id, error: err && err.message});
    } finally {
      this.active.delete(id);
      if (this.afterActive.has(id)) {
        const delayMs = this.afterActive.get(id);
        this.afterActive.delete(id);
        this.enqueue(id, {delayMs});
      }
      this._pump();
      if (this.active.size === 0 && this._idle) {
        const resolve = this._idle;
        this._idle = null;
        resolve();
      }
    }
  }
}

module.exports = { JobQueue };
