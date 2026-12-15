'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {planScenes, secondsToFrames, TRANSITION_FRAMES, ALLOWED_DURATIONS} = require('../src/templates/shared/timing');
const {loadTemplates, validateManifest} = require('../src/templates/registry');
const {CreateVideoSchema} = require('../src/validation');
const {formatMoney, buildAttributedCheckoutUrl, buildRedirectUrl, fingerprintRequest} = require('../src/engine/productMapper');
const {JobStore} = require('../src/engine/jobStore');
const {JobQueue} = require('../src/engine/queue');
const {signPayload, verifySignature, WebhookDispatcher} = require('../src/engine/webhooks');
const {summarise, estimateComputeCostUsd} = require('../src/engine/metrics');
const {resolveCopy} = require('../src/templates/shared/copy');
const {themeFor, contrastText} = require('../src/templates/shared/theme');

// ---------- timing ----------

test('planScenes fills the timeline exactly, including transition overlaps', () => {
  for (const seconds of ALLOWED_DURATIONS) {
    const total = secondsToFrames(seconds);
    const plan = planScenes(total, [{key: 'a', weight: 1}, {key: 'b', weight: 2}, {key: 'c', weight: 1}]);
    const sum = plan.reduce((acc, s) => acc + s.frames, 0);
    assert.equal(sum - (plan.length - 1) * TRANSITION_FRAMES, total, `${seconds}s timeline`);
  }
});

test('planScenes rejects scenes too short for their transitions', () => {
  assert.throws(() => planScenes(60, [{key: 'a', weight: 1}, {key: 'b', weight: 1}, {key: 'c', weight: 1000}]), /needs at least/);
});

// ---------- templates ----------

test('legacy and Phase 3A templates load and satisfy the manifest contract', () => {
  const templates = loadTemplates();
  assert.deepEqual([...templates.keys()].sort(), [
    'cinematic-reveal',
    'colour-collection',
    'colour-symphony',
    'crafted-perfection',
    'direct-sales',
    'drop-countdown',
    'editorial-lookbook',
    'fashion-editorial',
    'festive-edit',
    'flagship-reveal',
    'flagship-reveal-v2',
    'lifestyle-edit',
    'look-carousel',
    'luxury-editorial',
    'macro-fabric',
    'minimalist-perfection',
    'product-craftsmanship',
    'sale-tag',
    'styling-lifestyle',
    'three-reasons',
  ]);
  for (const t of templates.values()) {
    assert.ok(t.durations.length > 0, `${t.id} has durations`);
    assert.ok(t.durations.every((d) => ALLOWED_DURATIONS.includes(d)), `${t.id} durations are allowed`);
    assert.ok(t.mediaRequirements.minImages >= 1, `${t.id} needs images`);
    assert.equal(typeof t.buildCues, 'function');
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'src', 'templates', t.id, 'Scene.jsx')), `${t.id} has Scene.jsx`);
  }
});

test('manifest validation rejects unsupported durations and mismatched ids', () => {
  assert.throws(
    () => validateManifest({id: 'x', name: 'X', durations: [12], mediaRequirements: {minImages: 1}, defaultProps: {}}, 'x'),
    /not one of/,
  );
  assert.throws(
    () => validateManifest({id: 'y', name: 'X', durations: [10], mediaRequirements: {minImages: 1}, defaultProps: {}}, 'x'),
    /must match folder name/,
  );
});

test('default cues stay inside the video', () => {
  const {defaultCues} = require('../src/templates/shared/cues');
  for (const d of ALLOWED_DURATIONS) {
    const [cue] = defaultCues(d);
    assert.ok(cue.startSec >= 0 && cue.endSec <= d && cue.startSec < cue.endSec);
  }
});

test('copy resolution uses merchant overrides and the requested language', () => {
  const en = resolveCopy({language: 'en', objective: 'sale', product: {name: 'Shirt'}});
  assert.equal(en.headline, 'Shirt');
  assert.equal(en.cta, 'Shop the Sale');
  const override = resolveCopy({language: 'hi', objective: 'sale', product: {name: 'Shirt'}, copy: {cta: 'Buy'}});
  assert.equal(override.cta, 'Buy');
  assert.match(resolveCopy({language: 'hi'}).cta, /[ऀ-ॿ]/);
});

test('contrastText picks a readable foreground colour', () => {
  assert.equal(contrastText('#ffffff'), '#111111');
  assert.equal(contrastText('#000000'), '#ffffff');
  assert.equal(themeFor({primary: '#1d3557'}).primary, '#1d3557');
  assert.equal(themeFor({}).primary, '#1d1d1f');
});

// ---------- validation ----------

const validBody = () => ({
  merchantId: 'nidhi-jain-kumar',
  businessName: 'Nidhi Jain Kumar',
  brand: {colors: {primary: '#1d3557'}},
  productId: 'bandhani-shirt-01',
  product: {
    productId: 'bandhani-shirt-01',
    name: 'Bandhani Shirt',
    price: 2499,
    checkoutUrl: 'https://shop.example.com/checkout/bandhani-shirt-01',
    images: [{url: 'https://cdn.example.com/a.jpg'}, {url: 'https://cdn.example.com/b.jpg'}],
  },
  templateId: 'cinematic-reveal',
});

test('create-video schema applies defaults and accepts a valid request', () => {
  const parsed = CreateVideoSchema.parse(validBody());
  assert.equal(parsed.durationSeconds, 15);
  assert.equal(parsed.objective, 'conversion');
  assert.equal(parsed.language, 'en');
  assert.equal(parsed.product.currency, 'INR');
});

test('create-video schema rejects bad durations, colours, checkout URLs and unlicensed music', () => {
  assert.throws(() => CreateVideoSchema.parse({...validBody(), durationSeconds: 12}));
  assert.throws(() => CreateVideoSchema.parse({...validBody(), brand: {colors: {primary: 'red'}}}));
  const badCheckout = validBody();
  badCheckout.product.checkoutUrl = 'javascript:alert(1)';
  assert.throws(() => CreateVideoSchema.parse(badCheckout));
  assert.throws(() => CreateVideoSchema.parse({...validBody(), music: {url: 'https://cdn.example.com/track.mp3'}}));
});

// ---------- product mapping & attribution ----------

test('formatMoney formats INR without decimals', () => {
  assert.equal(formatMoney(2499, 'INR'), '₹2,499');
});

test('attributed checkout URLs keep merchant parameters and add attribution', () => {
  const url = new URL(
    buildAttributedCheckoutUrl('https://shop.example.com/checkout?cart=1', {contentId: 'vpc_abc', templateId: 'sale-tag', variantId: 'm'}),
  );
  assert.equal(url.searchParams.get('cart'), '1');
  assert.equal(url.searchParams.get('vpc'), 'vpc_abc');
  assert.equal(url.searchParams.get('utm_campaign'), 'sale-tag');
  assert.equal(url.searchParams.get('vpv'), 'm');
});

test('redirect URLs encode content and product ids', () => {
  assert.equal(
    buildRedirectUrl('https://api.example.com', {contentId: 'vpc_1', productId: 'p-1', variantId: 'm'}),
    'https://api.example.com/r/vpc_1/p-1?variant=m',
  );
});

test('request fingerprint ignores nothing that matters and is stable', () => {
  const product = {
    productId: 'p1',
    name: 'Shirt',
    price: 2499,
    currency: 'INR',
    checkoutUrl: 'https://shop.example.com/c',
    images: [{url: 'https://cdn.example.com/a.jpg'}],
    variants: [],
  };
  const base = {templateId: 'sale-tag', durationSeconds: 15, language: 'en', objective: 'sale', businessName: 'N', brand: {colors: {primary: '#111111'}}, product};
  const a = fingerprintRequest(base);
  assert.equal(a, fingerprintRequest({...base, callbackUrl: 'https://x.example.com/hook', previewId: 'prv_1'}));
  assert.notEqual(a, fingerprintRequest({...base, product: {...product, price: 1999}}));
  assert.notEqual(a, fingerprintRequest({...base, durationSeconds: 20}));
});

// ---------- metrics ----------

test('metrics summarise status counts, timing percentiles and cost', () => {
  const jobs = [
    {status: 'completed', metrics: {renderMs: 1000, totalMs: 1500, estimatedComputeCostUsd: 0.5}},
    {status: 'completed', metrics: {renderMs: 3000, totalMs: 3500, estimatedComputeCostUsd: 1.5}},
    {status: 'failed', metrics: null},
    {status: 'queued', metrics: null},
  ];
  const s = summarise(jobs);
  assert.equal(s.total, 4);
  assert.equal(s.completed, 2);
  assert.equal(s.failed, 1);
  assert.equal(s.successRate, 0.6667);
  assert.equal(s.render.avgMs, 2000);
  assert.equal(s.render.p95Ms, 3000);
  assert.equal(s.cost.estimatedComputeUsd, 2);
  assert.equal(estimateComputeCostUsd(10000, 0.0005), 0.005);
});

// ---------- job store ----------

test('job store round-trips through disk atomically', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'store-'));
  const file = path.join(dir, 'db.json');
  const store = new JobStore({file, flushDelayMs: 1});
  await store.load();
  store.put('jobs', 'vid_1', {id: 'vid_1', status: 'queued', nested: {a: 1}});
  store.update('jobs', 'vid_1', {status: 'completed'});
  await store.close();

  const reloaded = await new JobStore({file}).load();
  assert.equal(reloaded.get('jobs', 'vid_1').status, 'completed');
  assert.equal(reloaded.list('jobs').length, 1);
  assert.equal(reloaded.has('jobs', 'missing'), false);
  fs.rmSync(dir, {recursive: true, force: true});
});

test('job store returns copies so callers cannot mutate stored state', () => {
  const store = new JobStore();
  store.put('jobs', 'a', {status: 'queued'});
  const copy = store.get('jobs', 'a');
  copy.status = 'hacked';
  assert.equal(store.get('jobs', 'a').status, 'queued');
  assert.throws(() => store.get('nope', 'x'), /Unknown collection/);
});

// ---------- queue ----------

test('queue never runs more than its concurrency limit', async () => {
  let running = 0;
  let peak = 0;
  const done = [];
  const queue = new JobQueue({
    concurrency: 2,
    handler: async (id) => {
      running += 1;
      peak = Math.max(peak, running);
      await new Promise((r) => setTimeout(r, 20));
      running -= 1;
      done.push(id);
    },
  }).start();

  ['a', 'b', 'c', 'd', 'e'].forEach((id) => queue.enqueue(id));
  const deadline = Date.now() + 2000;
  while (done.length < 5 && Date.now() < deadline) await new Promise((r) => setTimeout(r, 5));
  await queue.stop();
  assert.equal(peak, 2);
  assert.equal(done.length, 5);
});

test('a re-enqueue requested while the job is running runs again after the delay', async () => {
  const runs = [];
  let queue;
  queue = new JobQueue({
    concurrency: 1,
    handler: async (id) => {
      runs.push(id);
      if (runs.length === 1) queue.enqueue(id, {delayMs: 20, rerunIfActive: true}); // what the worker does on a transient failure
    },
  }).start();
  queue.enqueue('retry-me');
  await new Promise((r) => setTimeout(r, 120));
  await queue.stop();
  assert.deepEqual(runs, ['retry-me', 'retry-me']);
});

test('queue ignores duplicate enqueues and honours delays', async () => {
  const seen = [];
  const queue = new JobQueue({concurrency: 1, handler: async (id) => seen.push(id)}).start();
  assert.equal(queue.enqueue('x'), true);
  assert.equal(queue.enqueue('x'), false);
  assert.equal(queue.enqueue('later', {delayMs: 30}), true);
  assert.equal(queue.enqueue('later', {delayMs: 30}), false);
  await new Promise((r) => setTimeout(r, 80));
  await queue.stop();
  assert.deepEqual(seen, ['x', 'later']);
});

// ---------- webhooks ----------

test('webhook signatures verify, reject tampering and expire', () => {
  const secret = 'whsec_test';
  const body = JSON.stringify({type: 'video.completed'});
  const header = signPayload(secret, body, 1_000_000);
  assert.equal(verifySignature(secret, header, body, {now: 1_000_000 * 1000}), true);
  assert.equal(verifySignature(secret, header, body + ' ', {now: 1_000_000 * 1000}), false);
  assert.equal(verifySignature('other', header, body, {now: 1_000_000 * 1000}), false);
  assert.equal(verifySignature(secret, header, body, {now: (1_000_000 + 10_000) * 1000}), false);
});

test('webhook dispatcher retries server errors and stops on client errors', async () => {
  const statuses = [500, 503, 200];
  const calls = [];
  const retrying = new WebhookDispatcher({
    maxAttempts: 5,
    baseDelayMs: 1,
    sleep: async () => {},
    fetchImpl: async (url, init) => {
      calls.push(init.headers['X-Vyaparify-Signature']);
      return new Response('', {status: statuses.shift()});
    },
  });
  const ok = await retrying.deliver({url: 'https://hook.example.com', secret: 's', type: 'video.completed', data: {}});
  assert.equal(ok.delivered, true);
  assert.equal(ok.attempts, 3);
  assert.equal(calls.length, 3);

  const rejecting = new WebhookDispatcher({maxAttempts: 5, baseDelayMs: 1, sleep: async () => {}, fetchImpl: async () => new Response('', {status: 400})});
  const no = await rejecting.deliver({url: 'https://hook.example.com', secret: 's', type: 'video.failed', data: {}});
  assert.equal(no.delivered, false);
  assert.equal(no.attempts, 1);
  assert.equal(no.final, true);
});
