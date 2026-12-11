'use strict';

// End-to-end API tests. The real HTTP app, queue, worker and engine run; only
// the edges are faked: FFmpeg, Remotion rendering, asset downloads and the
// webhook transport. Chromium is not needed.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {loadConfig} = require('../src/config');
const {createContainer} = require('../src/container');
const {createApp} = require('../src/app');
const {PermanentError, TransientError} = require('../src/errors');
const {verifySignature} = require('../src/engine/webhooks');

const silent = {debug() {}, info() {}, warn() {}, error() {}};
const MERCHANT = 'nidhi-jain-kumar';

async function setup({env = {}, renderer: rendererOverride} = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-api-'));
  const config = loadConfig({
    DATA_DIR: tmp,
    OUTPUT_DIR: path.join(tmp, 'out'),
    WORK_DIR: path.join(tmp, 'work'),
    DB_FILE: '',
    PORT: '0',
    PUBLIC_BASE_URL: 'http://reels.test',
    RENDER_RETRY_BASE_MS: '1',
    ...env,
  });

  const webhookCalls = [];
  const renderer = rendererOverride || {
    failures: [],
    async render({outputPath, onProgress}) {
      if (this.failures.length) throw this.failures.shift();
      onProgress?.(0.5);
      fs.writeFileSync(outputPath, 'mp4-bytes');
      return {frames: 450, fps: 30};
    },
    async still({outputPath}) {
      if (this.failures.length) throw this.failures.shift();
      fs.writeFileSync(outputPath, 'png-bytes');
      return {outputPath};
    },
    async close() {},
  };

  const container = createContainer({
    config,
    logger: silent,
    renderer,
    ffmpeg: {
      image: async (input, output) => fs.writeFileSync(output, 'jpg'),
      video: async (input, output) => fs.writeFileSync(output, 'mp4'),
      duration: async () => 15,
    },
    fetchImpl: async () => new Response(Buffer.from('image-bytes'), {status: 200}),
    webhookFetch: async (url, init) => {
      webhookCalls.push({url, headers: init.headers, body: init.body});
      return new Response('', {status: 200});
    },
    sleep: async () => {},
  });
  await container.store.load();
  container.queue.start();

  const app = createApp(container);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  const {apiKey, webhookSecret} = container.engine.createMerchant({id: MERCHANT, name: 'Nidhi Jain Kumar'});
  const other = container.engine.createMerchant({id: 'other-shop', name: 'Other Shop'});

  const api = async (method, urlPath, {key = apiKey, body, headers = {}, redirect = 'follow'} = {}) => {
    const res = await fetch(base + urlPath, {
      method,
      redirect,
      headers: {'content-type': 'application/json', ...(key ? {authorization: `Bearer ${key}`} : {}), ...headers},
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = text;
    }
    return {status: res.status, json, headers: res.headers};
  };

  const close = async () => {
    await new Promise((r) => server.close(r));
    await container.queue.stop();
    await container.worker.drainWebhooks();
    fs.rmSync(tmp, {recursive: true, force: true});
  };

  return {container, config, renderer, base, api, apiKey, otherKey: other.apiKey, webhookSecret, webhookCalls, close};
}

async function waitFor(fn, {timeoutMs = 5000, intervalMs = 10} = {}) {
  const start = Date.now();
  for (;;) {
    const value = await fn();
    if (value) return value;
    if (Date.now() - start > timeoutMs) throw new Error('waitFor timed out');
    await new Promise((r) => setTimeout(r, intervalMs));
  }
}

const product = () => ({
  name: 'Bandhani Shirt — Indigo Sunset',
  description: 'Hand-tied bandhani on cotton.',
  features: ['Hand-tied bandhani', 'Breathable cotton'],
  price: 2499,
  compareAtPrice: 3199,
  currency: 'INR',
  checkoutUrl: 'https://shop.example.com/checkout/bandhani-shirt-01?cart=1',
  variants: [
    {id: 's', label: 'S', available: true},
    {id: 'm', label: 'M', available: true},
    {id: 'l', label: 'L', available: false},
  ],
  images: [{url: 'https://cdn.example.com/look-1.jpg', role: 'hero'}, {url: 'https://cdn.example.com/look-2.jpg', role: 'detail'}],
});

const videoBody = (overrides = {}) => ({
  merchantId: MERCHANT,
  businessName: 'Nidhi Jain Kumar',
  brand: {colors: {primary: '#1d3557', accent: '#e63946'}},
  productId: 'bandhani-shirt-01',
  templateId: 'cinematic-reveal',
  durationSeconds: 15,
  objective: 'conversion',
  language: 'en',
  ...overrides,
});

test('requests without a valid key are rejected, and merchants cannot touch each other', async () => {
  const s = await setup();
  try {
    assert.equal((await s.api('GET', '/v1/templates', {key: null})).status, 401);
    assert.equal((await s.api('GET', '/v1/templates', {key: 'vpy_live_wrong'})).status, 401);
    const crossMerchant = await s.api('POST', '/v1/videos', {key: s.otherKey, body: videoBody({product: {productId: 'bandhani-shirt-01', ...product()}})});
    assert.equal(crossMerchant.status, 403);
    assert.equal(crossMerchant.json.error.code, 'FORBIDDEN');
  } finally {
    await s.close();
  }
});

test('full flow: catalogue, render, shoppable manifest, attribution, conversion, webhook', async () => {
  const s = await setup();
  try {
    const put = await s.api('PUT', '/v1/products/bandhani-shirt-01', {body: product()});
    assert.equal(put.status, 200);
    assert.equal(put.json.productId, 'bandhani-shirt-01', 'productId comes from the path');

    const created = await s.api('POST', '/v1/videos', {body: videoBody({callbackUrl: 'https://hooks.example.com/vyaparify'})});
    assert.equal(created.status, 202);
    assert.match(created.headers.get('location'), /^\/v1\/videos\/vid_/);
    const id = created.json.id;
    const contentId = created.json.contentId;
    assert.match(contentId, /^vpc_/);

    const done = await waitFor(async () => {
      const r = await s.api('GET', `/v1/videos/${id}`);
      return r.json.status === 'completed' ? r.json : null;
    });
    assert.ok(done.outputUrl.startsWith(`http://reels.test/files/${MERCHANT}/${contentId}.mp4`));
    assert.equal(done.playerUrl, `http://reels.test/player/${contentId}`);
    assert.equal(done.metrics.verifiedDurationSec, 15);
    assert.ok(done.metrics.renderMs >= 0 && done.metrics.estimatedComputeCostUsd >= 0);
    assert.equal(done.renderToken, undefined, 'render token is never exposed');

    const manifest = await s.api('GET', `/v1/public/videos/${contentId}/manifest`);
    assert.equal(manifest.status, 200);
    assert.equal(manifest.json.cards[0].name, 'Bandhani Shirt — Indigo Sunset');
    assert.equal(manifest.json.cards[0].priceLabel, '₹2,499');
    assert.equal(manifest.json.cards[0].compareAtLabel, '₹3,199');
    assert.equal(manifest.json.cards[0].variants.length, 3);
    assert.equal(manifest.json.cues[0].cardIndex, 0);

    const redirect = await s.api('GET', `/r/${contentId}/bandhani-shirt-01?variant=m`, {redirect: 'manual'});
    assert.equal(redirect.status, 302);
    const target = new URL(redirect.headers.get('location'));
    assert.equal(target.searchParams.get('cart'), '1', 'merchant parameters preserved');
    assert.equal(target.searchParams.get('vpc'), contentId);
    assert.equal(target.searchParams.get('vpv'), 'm');
    assert.equal(target.searchParams.get('utm_medium'), 'shoppable_video');

    const soldOut = await s.api('GET', `/r/${contentId}/bandhani-shirt-01?variant=l`, {redirect: 'manual'});
    assert.equal(soldOut.status, 409);

    const conv = await s.api('POST', '/v1/attribution/conversions', {body: {contentId, orderId: 'ord-1001', amount: 2499, currency: 'INR'}});
    assert.equal(conv.status, 201);
    assert.equal(conv.json.duplicate, false);
    const dupe = await s.api('POST', '/v1/attribution/conversions', {body: {contentId, orderId: 'ord-1001', amount: 2499, currency: 'INR'}});
    assert.equal(dupe.status, 200);
    assert.equal(dupe.json.duplicate, true);

    const attribution = await s.api('GET', `/v1/videos/${id}/attribution`);
    assert.equal(attribution.json.clicks, 1, 'the sold-out click was not counted');
    assert.equal(attribution.json.conversions, 1);
    assert.equal(attribution.json.revenue, 2499);
    assert.equal(attribution.json.conversionRate, 1);

    const metrics = await s.api('GET', '/v1/metrics');
    assert.equal(metrics.json.completed, 1);

    const byProduct = await s.api('GET', '/v1/products/bandhani-shirt-01/videos');
    assert.equal(byProduct.json.data[0].id, id);

    await waitFor(() => s.webhookCalls.some((c) => c.headers['X-Vyaparify-Event'] === 'video.completed'));
    await s.container.worker.drainWebhooks();
    const call = s.webhookCalls.find((c) => c.headers['X-Vyaparify-Event'] === 'video.completed');
    assert.equal(call.url, 'https://hooks.example.com/vyaparify');
    assert.equal(call.headers['X-Vyaparify-Event'], 'video.completed');
    assert.equal(verifySignature(s.webhookSecret, call.headers['X-Vyaparify-Signature'], call.body), true);
    const payload = JSON.parse(call.body);
    assert.equal(payload.data.contentId, contentId);
  } finally {
    await s.close();
  }
});

test('validation and access errors use stable codes', async () => {
  const s = await setup();
  try {
    await s.api('PUT', '/v1/products/bandhani-shirt-01', {body: product()});

    const badDuration = await s.api('POST', '/v1/videos', {body: videoBody({durationSeconds: 12})});
    assert.equal(badDuration.status, 400);
    assert.equal(badDuration.json.error.code, 'VALIDATION_ERROR');

    const noTemplate = await s.api('POST', '/v1/videos', {body: videoBody({templateId: 'nope'})});
    assert.equal(noTemplate.json.error.code, 'TEMPLATE_NOT_FOUND');

    const unsupported = await s.api('POST', '/v1/videos', {body: videoBody({templateId: 'look-carousel', durationSeconds: 10})});
    assert.equal(unsupported.status, 422);
    assert.equal(unsupported.json.error.code, 'DURATION_NOT_SUPPORTED');
    assert.deepEqual(unsupported.json.error.details.allowed, [15, 20, 30]);

    const noProduct = await s.api('POST', '/v1/videos', {body: videoBody({productId: 'missing-sku'})});
    assert.equal(noProduct.json.error.code, 'PRODUCT_NOT_FOUND');

    const oneImage = await s.api('POST', '/v1/videos', {
      body: videoBody({productId: 'thin', product: {...product(), productId: 'thin', images: [{url: 'https://cdn.example.com/only.jpg'}]}}),
    });
    assert.equal(oneImage.json.error.code, 'INSUFFICIENT_MEDIA');

    const mismatch = await s.api('POST', '/v1/videos', {body: videoBody({merchantId: 'other-shop'})});
    assert.equal(mismatch.status, 403);

    const badColour = await s.api('POST', '/v1/videos', {body: videoBody({brand: {colors: {primary: 'red'}}})});
    assert.equal(badColour.status, 400);

    const badCallback = await s.api('POST', '/v1/videos', {body: videoBody({callbackUrl: 'http://127.0.0.1/hook'})});
    assert.equal(badCallback.status, 422);
    assert.equal(badCallback.json.error.code, 'CALLBACK_URL_INSECURE');

    const created = await s.api('POST', '/v1/videos', {body: videoBody()});
    const other = await s.api('GET', `/v1/videos/${created.json.id}`, {key: s.otherKey});
    assert.equal(other.status, 404, 'other merchants see 404, not the resource');
  } finally {
    await s.close();
  }
});

test('idempotency keys return the original video instead of rendering twice', async () => {
  const s = await setup();
  try {
    await s.api('PUT', '/v1/products/bandhani-shirt-01', {body: product()});
    const first = await s.api('POST', '/v1/videos', {body: videoBody(), headers: {'idempotency-key': 'checkout-42'}});
    const second = await s.api('POST', '/v1/videos', {body: videoBody(), headers: {'idempotency-key': 'checkout-42'}});
    assert.equal(first.status, 202);
    assert.equal(second.status, 200);
    assert.equal(second.json.replayed, true);
    assert.equal(second.json.id, first.json.id);
  } finally {
    await s.close();
  }
});

test('transient render failures are retried with backoff and then succeed', async () => {
  const s = await setup();
  try {
    s.renderer.failures.push(new TransientError('chromium crashed', 'RENDER_FAILED'));
    await s.api('PUT', '/v1/products/bandhani-shirt-01', {body: product()});
    const created = await s.api('POST', '/v1/videos', {body: videoBody()});
    const done = await waitFor(async () => {
      const r = await s.api('GET', `/v1/videos/${created.json.id}`);
      return r.json.status === 'completed' ? r.json : null;
    });
    assert.equal(done.attempts, 2);
    assert.equal(done.metrics.attempts, 2);
    assert.equal(done.lastError.code, 'RENDER_FAILED');
  } finally {
    await s.close();
  }
});

test('permanent failures stop immediately and notify the merchant', async () => {
  const s = await setup();
  try {
    s.renderer.failures.push(new PermanentError('corrupt media', 'MEDIA_DECODE_FAILED'));
    await s.api('PUT', '/v1/products/bandhani-shirt-01', {body: product()});
    const created = await s.api('POST', '/v1/videos', {body: videoBody({callbackUrl: 'https://hooks.example.com/fail'})});
    const failed = await waitFor(async () => {
      const r = await s.api('GET', `/v1/videos/${created.json.id}`);
      return r.json.status === 'failed' ? r.json : null;
    });
    assert.equal(failed.attempts, 1);
    assert.equal(failed.error.code, 'MEDIA_DECODE_FAILED');
    await waitFor(() => s.webhookCalls.some((c) => c.headers['X-Vyaparify-Event'] === 'video.failed'));
    const types = s.webhookCalls.map((c) => c.headers['X-Vyaparify-Event']);
    assert.deepEqual(types, ['video.rendering', 'video.failed']);
  } finally {
    await s.close();
  }
});

test('preview must be approved, and the approval is bound to the exact request', async () => {
  const s = await setup();
  try {
    await s.api('PUT', '/v1/products/bandhani-shirt-01', {body: product()});
    const previewBody = {...videoBody(), templateId: 'sale-tag', objective: 'sale'};
    delete previewBody.product;

    const preview = await s.api('POST', '/v1/previews', {body: previewBody});
    assert.equal(preview.status, 202);
    const ready = await waitFor(async () => {
      const r = await s.api('GET', `/v1/previews/${preview.json.id}`);
      return r.json.status === 'completed' ? r.json : null;
    });
    assert.ok(ready.imageUrl.endsWith('.png'));

    const early = await s.api('POST', '/v1/videos', {body: {...previewBody, previewId: ready.id}});
    assert.equal(early.json.error.code, 'PREVIEW_NOT_APPROVED');

    const approved = await s.api('POST', `/v1/previews/${ready.id}/approve`);
    assert.equal(approved.json.status, 'approved');

    const video = await s.api('POST', '/v1/videos', {body: {...previewBody, previewId: ready.id}});
    assert.equal(video.status, 202);
    assert.equal(video.json.previewId, ready.id);

    const changed = await s.api('POST', '/v1/videos', {body: {...previewBody, previewId: ready.id, durationSeconds: 20}});
    assert.equal(changed.status, 409, 'a different duration is a different video');
    assert.equal(changed.json.error.code, 'PREVIEW_MISMATCH');
  } finally {
    await s.close();
  }
});

test('preview mismatch is reported when the price changes after approval', async () => {
  const s = await setup();
  try {
    await s.api('PUT', '/v1/products/bandhani-shirt-01', {body: product()});
    const body = {...videoBody(), templateId: 'sale-tag', objective: 'sale'};
    delete body.product;
    const preview = await s.api('POST', '/v1/previews', {body});
    await waitFor(async () => (await s.api('GET', `/v1/previews/${preview.json.id}`)).json.status === 'completed');
    await s.api('POST', `/v1/previews/${preview.json.id}/approve`);

    await s.api('PUT', '/v1/products/bandhani-shirt-01', {body: {...product(), price: 1999}});
    const video = await s.api('POST', '/v1/videos', {body: {...body, previewId: preview.json.id}});
    assert.equal(video.status, 409);
    assert.equal(video.json.error.code, 'PREVIEW_MISMATCH');
  } finally {
    await s.close();
  }
});

test('REQUIRE_APPROVED_PREVIEW blocks renders without an approved preview', async () => {
  const s = await setup({env: {REQUIRE_APPROVED_PREVIEW: 'true'}});
  try {
    await s.api('PUT', '/v1/products/bandhani-shirt-01', {body: product()});
    const blocked = await s.api('POST', '/v1/videos', {body: videoBody()});
    assert.equal(blocked.status, 422);
    assert.equal(blocked.json.error.code, 'PREVIEW_REQUIRED');
  } finally {
    await s.close();
  }
});

test('health check and unknown routes', async () => {
  const s = await setup();
  try {
    const health = await s.api('GET', '/healthz', {key: null});
    assert.equal(health.status, 200);
    assert.equal(health.json.ok, true);
    const missing = await s.api('GET', '/v1/nope');
    assert.equal(missing.status, 404);
    assert.equal(missing.json.error.code, 'NOT_FOUND');
  } finally {
    await s.close();
  }
});
