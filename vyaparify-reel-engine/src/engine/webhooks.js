'use strict';

const crypto = require('node:crypto');
const {newEventId} = require('./ids');

// Signature header format: "t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<body>">".
function signPayload(secret, body, timestamp = Math.floor(Date.now() / 1000)) {
  const v1 = crypto.createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
  return `t=${timestamp},v1=${v1}`;
}

// Receivers should call this with the raw request body and a tolerance window.
function verifySignature(secret, header, body, {toleranceSec = 300, now = Date.now()} = {}) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(',').map((p) => p.split('=')));
  const t = Number(parts.t);
  if (!Number.isFinite(t)) return false;
  if (Math.abs(Math.floor(now / 1000) - t) > toleranceSec) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${t}.${body}`).digest('hex');
  const given = parts.v1 || '';
  return given.length === expected.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

// Delivers one event with exponential backoff. 4xx responses (except 408/429)
// are treated as final because the receiver rejected the payload.
class WebhookDispatcher {
  constructor({maxAttempts = 5, baseDelayMs = 2000, timeoutMs = 10000, fetchImpl = fetch, sleep = defaultSleep, logger = null} = {}) {
    this.maxAttempts = maxAttempts;
    this.baseDelayMs = baseDelayMs;
    this.timeoutMs = timeoutMs;
    this.fetchImpl = fetchImpl;
    this.sleep = sleep;
    this.logger = logger;
  }

  async deliver({url, secret, type, data}) {
    const body = JSON.stringify({id: newEventId(), type, created: new Date().toISOString(), data});
    let lastStatus = null;
    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      try {
        const res = await this.fetchImpl(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'vyaparify-reel-engine/1.0',
            'X-Vyaparify-Event': type,
            'X-Vyaparify-Signature': signPayload(secret, body),
          },
          body,
          signal: AbortSignal.timeout(this.timeoutMs),
        });
        lastStatus = res.status;
        if (res.ok) return {delivered: true, attempts: attempt, status: res.status};
        if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) {
          return {delivered: false, attempts: attempt, status: res.status, final: true};
        }
      } catch (err) {
        lastStatus = err.message;
      }
      if (attempt < this.maxAttempts) {
        await this.sleep(this.baseDelayMs * 2 ** (attempt - 1));
      }
    }
    this.logger?.warn('webhook delivery exhausted', {url, type, lastStatus});
    return {delivered: false, attempts: this.maxAttempts, status: lastStatus, final: false};
  }
}

function defaultSleep(ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    timer.unref?.();
  });
}

module.exports = {WebhookDispatcher, signPayload, verifySignature};
