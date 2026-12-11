'use strict';

// Generate one preview per template for a product fixture.
// Stops at preview generation. Approval and the final render are separate steps.
//
//   node pilot/run-previews.js fixtures/rani-pink-shirt.json
//
// Writes:
//   pilot/data/        database (persisted, so approval can happen later)
//   pilot/data/merchant-key.txt   pilot API key (local only, git-ignored)
//   pilot/output/previews/<productId>/ six PNG previews, contact sheet, report.json

const path = require('node:path');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const {spawnSync} = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const PILOT = __dirname;
const PORT = Number(process.env.PILOT_PORT || 4200);
const BASE = `http://127.0.0.1:${PORT}`;
const MERCHANT_ID = 'nidhi-jain-kumar';
const DURATION = 15;
const fixturePath = path.resolve(PILOT, process.argv[2] || 'fixtures/rani-pink-shirt.json');

Object.assign(process.env, {
  PORT: String(PORT),
  PUBLIC_BASE_URL: BASE,
  DATA_DIR: path.join(PILOT, 'data'),
  DB_FILE: path.join(PILOT, 'data', 'db.json'),
  WORK_DIR: path.join(PILOT, 'data', 'work'),
  OUTPUT_DIR: path.join(PILOT, 'output'),
  RENDER_CONCURRENCY: process.env.RENDER_CONCURRENCY || '2',
  LOG_LEVEL: 'warn',
});

const {start} = require(path.join(ROOT, 'src', 'index'));

const log = (...a) => console.log('[pilot]', ...a);

async function api(key, method, p, body) {
  const res = await fetch(BASE + p, {
    method,
    headers: {'content-type': 'application/json', authorization: `Bearer ${key}`},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  return {status: res.status, json};
}

async function waitFor(fn, label, timeoutMs = 900000) {
  const end = Date.now() + timeoutMs;
  for (;;) {
    const r = await fn();
    if (r.done) return r.value;
    if (r.failed) throw new Error(`${label} failed: ${JSON.stringify(r.error)}`);
    if (Date.now() > end) throw new Error(`${label} timed out`);
    await new Promise((res) => setTimeout(res, 1500));
  }
}

function contactSheet(files, out) {
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
  const inputs = files.flatMap((f) => ['-i', f]);
  const scale = files.map((_, i) => `[${i}:v]scale=360:640,setsar=1[v${i}]`).join(';');
  // Two rows of three
  const row1 = `[v0][v1][v2]hstack=inputs=3[r1]`;
  const row2 = `[v3][v4][v5]hstack=inputs=3[r2]`;
  const stack = `[r1][r2]vstack=inputs=2[out]`;
  const r = spawnSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', ...inputs, '-filter_complex', `${scale};${row1};${row2};${stack}`, '-map', '[out]', out], {windowsHide: true});
  return r.status === 0;
}

async function main() {
  const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
  const {product, _source, ...baseBody} = fixture; // eslint-disable-line no-unused-vars
  const HEADLINE = (fixture.copy && fixture.copy.headline) || product.name;

  const instance = await start();
  const {engine, store, templates} = instance;
  try {
    const keyFile = path.join(PILOT, 'data', 'merchant-key.txt');
    let key;
    if (fs.existsSync(keyFile)) {
      key = fs.readFileSync(keyFile, 'utf8').trim();
    } else {
      if (store.has('merchants', MERCHANT_ID)) {
        throw new Error(`merchant key is missing at ${keyFile}; refusing to replace the existing merchant`);
      }
      const merchant = engine.createMerchant({id: MERCHANT_ID, name: 'Nidhi Jain Kumar'});
      await fsp.mkdir(path.dirname(keyFile), {recursive: true});
      await fsp.writeFile(keyFile, merchant.apiKey + '\n');
      key = merchant.apiKey;
      log('merchant created; key saved to pilot/data/merchant-key.txt');
    }

    const put = await api(key, 'PUT', `/v1/products/${fixture.productId}`, {...product, facts: fixture.facts || {}});
    if (put.status !== 200) throw new Error(`product upsert failed: ${JSON.stringify(put.json)}`);
    log(`catalogue: ${product.name} (productId ${fixture.productId}), from ₹${product.price}`);

    const tplResponse = await api(key, 'GET', '/v1/templates');
    if (tplResponse.status !== 200 || !Array.isArray(tplResponse.json.data)) {
      throw new Error(`template listing failed: ${JSON.stringify(tplResponse.json)}`);
    }
    const tplList = tplResponse.json.data;
    const requests = [];
    for (const t of tplList) {
      const body = {...baseBody, templateId: t.id, durationSeconds: DURATION, objective: t.objectives[0], copy: {...fixture.copy, headline: HEADLINE}};
      const r = await api(key, 'POST', '/v1/previews', body);
      if (r.status !== 202) throw new Error(`preview ${t.id} rejected: ${JSON.stringify(r.json)}`);
      requests.push({templateId: t.id, objective: t.objectives[0], previewId: r.json.id});
    }
    log(`queued ${requests.length} previews`);

    const started = Date.now();
    const results = [];
    for (const req of requests) {
      const final = await waitFor(async () => {
        const r = await api(key, 'GET', `/v1/previews/${req.previewId}`);
        if (r.status !== 200) return {failed: true, error: r.json.error || r.json};
        if (r.json.status === 'completed') return {done: true, value: r.json};
        if (r.json.status === 'failed') return {failed: true, error: r.json.error};
        return {done: false};
      }, `preview ${req.templateId}`);
      const rec = store.get('previews', req.previewId);
      results.push({
        templateId: req.templateId,
        objective: req.objective,
        previewId: req.previewId,
        status: final.status,
        imageUrl: final.imageUrl,
        localFile: null,
        metrics: rec.metrics,
      });
      log(`${req.templateId}: completed (render ${rec.metrics.renderMs} ms)`);
    }
    const wallMs = Date.now() - started;

    const dir = path.join(PILOT, 'output', 'previews', fixture.productId);
    await fsp.mkdir(dir, {recursive: true});
    for (const r of results) {
      const dest = path.join(dir, `${r.templateId}.png`);
      const res = await fetch(r.imageUrl);
      await fsp.writeFile(dest, Buffer.from(await res.arrayBuffer()));
      r.localFile = dest;
    }
    const sheet = path.join(dir, 'contact-sheet.png');
    const sheetOk = contactSheet(results.map((r) => r.localFile), sheet);

    const report = {
      merchantId: MERCHANT_ID,
      productId: fixture.productId,
      durationSeconds: DURATION,
      headlineOverride: HEADLINE,
      wallClockMs: wallMs,
      contactSheet: sheetOk ? sheet : null,
      previews: results.map(({localFile, ...rest}) => ({...rest, file: localFile})),
    };
    await fsp.writeFile(path.join(dir, 'report.json'), JSON.stringify(report, null, 2));
    log(`contact sheet: ${sheetOk ? sheet : 'FAILED'}`);
    log(`report: ${path.join(dir, 'report.json')}`);
    log(`previews in store: ${store.list('previews').length}; wall clock ${Math.round(wallMs / 1000)} s`);
  } finally {
    await instance.close();
  }
}

main()
  .then(() => {
    process.exitCode = 0;
    setTimeout(() => process.exit(0), 300).unref();
  })
  .catch((err) => {
    console.error('[pilot] FAILED:', err.message);
    process.exitCode = 1;
    setTimeout(() => process.exit(1), 300).unref();
  });
