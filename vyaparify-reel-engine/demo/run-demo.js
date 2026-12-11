'use strict';

// End-to-end demonstration for the Nidhi Jain Kumar Bandhani collection.
//
//   npm run demo
//
// What it does:
//   1. Generates PLACEHOLDER media (replace with real product photography).
//   2. Starts the API, render queue and player on localhost.
//   3. Creates a merchant and API key, and loads the Bandhani shirt into the catalogue.
//   4. Generates a preview for every template, approves one, and renders the full video.
//   5. Receives and verifies the signed completion webhook.
//   6. Simulates a shopper click through attribution and a conversion.
//
// Everything is written under output/demo/ and data/demo/. It is reset on each run.

const path = require('node:path');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const http = require('node:http');
const {spawnSync} = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const DEMO_PORT = Number(process.env.DEMO_PORT || 4100);
const ASSET_PORT = 4101;
const HOOK_PORT = 4102;
const ASSET_BASE = `http://127.0.0.1:${ASSET_PORT}`;
const HOOK_URL = `http://127.0.0.1:${HOOK_PORT}/hook`;
const MERCHANT_ID = 'nidhi-jain-kumar';
const TEMPLATE_DURATION = 15;
const FINAL_TEMPLATE = 'cinematic-reveal';

// Configure before the engine modules read the environment.
Object.assign(process.env, {
  PORT: String(DEMO_PORT),
  PUBLIC_BASE_URL: `http://127.0.0.1:${DEMO_PORT}`,
  DATA_DIR: path.join(ROOT, 'data', 'demo'),
  DB_FILE: path.join(ROOT, 'data', 'demo', 'db.json'),
  WORK_DIR: path.join(ROOT, 'data', 'demo', 'work'),
  OUTPUT_DIR: path.join(ROOT, 'output', 'demo'),
  RENDER_CONCURRENCY: process.env.RENDER_CONCURRENCY || '2',
  ALLOW_PRIVATE_ASSET_URLS: 'true', // the demo asset server and webhook receiver run on 127.0.0.1
  ALLOW_HTTP_CALLBACKS: 'true',
  LOG_LEVEL: process.env.LOG_LEVEL || 'warn',
});

const {start} = require('../src/index');
const {verifySignature} = require('../src/engine/webhooks');
const {main: makePlaceholders} = require('./make-placeholders');

const log = (...args) => console.log('[demo]', ...args);

function serveAssets() {
  const dir = path.join(__dirname, 'assets');
  return http
    .createServer(async (req, res) => {
      const name = path.basename(decodeURIComponent(req.url.split('?')[0]));
      const file = path.join(dir, name);
      if (!fs.existsSync(file)) {
        res.writeHead(404).end();
        return;
      }
      const type = name.endsWith('.png') ? 'image/png' : name.endsWith('.mp4') ? 'video/mp4' : 'image/jpeg';
      res.writeHead(200, {'content-type': type});
      fs.createReadStream(file).pipe(res);
    })
    .listen(ASSET_PORT, '127.0.0.1');
}

function startWebhookReceiver(secret, received) {
  return http
    .createServer((req, res) => {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', () => {
        const valid = verifySignature(secret, req.headers['x-vyaparify-signature'], body);
        received.push({event: req.headers['x-vyaparify-event'], valid, body: JSON.parse(body)});
        res.writeHead(200).end('ok');
      });
    })
    .listen(HOOK_PORT, '127.0.0.1');
}

async function api(base, key, method, urlPath, body, headers = {}) {
  const res = await fetch(base + urlPath, {
    signal: AbortSignal.timeout(60000),
    method,
    redirect: 'manual',
    headers: {'content-type': 'application/json', authorization: `Bearer ${key}`, ...headers},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (res.status >= 400 && res.status !== 409) {
    // Surface API errors; 409 is handled by callers that expect it.
    throw new Error(`${method} ${urlPath} -> ${res.status}: ${JSON.stringify(json)}`);
  }
  return {status: res.status, json, headers: res.headers};
}

async function waitUntil(fn, label, {timeoutMs = 900000, intervalMs = 1000} = {}) {
  const deadline = Date.now() + timeoutMs;
  let last = '';
  for (;;) {
    const value = await fn();
    if (value && value.done) return value.result;
    if (value && value.status && value.status !== last) {
      last = value.status;
      log(`${label}: ${value.status}${value.progress != null ? ` (${Math.round(value.progress * 100)}%)` : ''}`);
    }
    if (value && value.status === 'failed') throw new Error(`${label} failed: ${JSON.stringify(value.error)}`);
    if (Date.now() > deadline) throw new Error(`${label} timed out`);
    await new Promise((r) => setTimeout(r, intervalMs));
  }
}

function loadFixture() {
  const raw = fs.readFileSync(path.join(ROOT, 'pilot', 'fixtures', 'rani-pink-shirt.json'), 'utf8');
  const fixture = JSON.parse(raw.replaceAll('{{ASSET}}', ASSET_BASE));
  delete fixture._note;
  return fixture;
}

// Request body without the inline product: the catalogue entry is used instead,
// so previews and renders are guaranteed to share the same product data.
function requestBody(baseBody, overrides) {
  return {...baseBody, ...overrides};
}

async function makeContactSheet(files, outFile) {
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
  const inputs = files.flatMap((f) => ['-i', f]);
  const scales = files.map((_, i) => `[${i}:v]scale=270:480,setsar=1[v${i}]`).join(';');
  const stack = `${files.map((_, i) => `[v${i}]`).join('')}hstack=inputs=${files.length}[out]`;
  const r = spawnSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', ...inputs, '-filter_complex', `${scales};${stack}`, '-map', '[out]', outFile], {windowsHide: true});
  return r.status === 0;
}

async function main() {
  log('resetting demo data');
  await fsp.rm(path.join(ROOT, 'data', 'demo'), {recursive: true, force: true});
  await fsp.rm(path.join(ROOT, 'output', 'demo'), {recursive: true, force: true});

  if (!fs.existsSync(path.join(__dirname, 'assets', 'placeholder-clip.mp4'))) {
    log('generating placeholder media with FFmpeg');
    await makePlaceholders();
  }

  const assetServer = serveAssets();
  const received = [];

  const instance = await start();
  const {engine, logger} = instance;
  const merchant = engine.createMerchant({id: MERCHANT_ID, name: 'Nidhi Jain Kumar'});
  const receiver = startWebhookReceiver(merchant.webhookSecret, received);
  const base = `http://127.0.0.1:${DEMO_PORT}`;
  const key = merchant.apiKey;
  const fixture = loadFixture();

  log(`API running at ${base}`);
  log('loading catalogue');
  const {product, ...baseBody} = fixture;
  await api(base, key, 'PUT', `/v1/products/${fixture.productId}`, product);

  const templates = (await api(base, key, 'GET', '/v1/templates')).json.data;
  log(`templates available: ${templates.map((t) => t.id).join(', ')}`);

  const previewIds = {};
  for (const t of templates) {
    const body = requestBody(baseBody, {templateId: t.id, durationSeconds: TEMPLATE_DURATION, objective: t.objectives[0]});
    const created = await api(base, key, 'POST', '/v1/previews', body);
    previewIds[t.id] = created.json.id;
  }
  log('previews queued for all six templates');

  const previewFiles = {};
  for (const t of templates) {
    const id = previewIds[t.id];
    const preview = await waitUntil(
      async () => {
        const r = (await api(base, key, 'GET', `/v1/previews/${id}`)).json;
        return r.status === 'completed' ? {done: true, result: r} : {status: `${t.id} preview ${r.status}`};
      },
      `preview ${t.id}`,
    );
    previewFiles[t.id] = preview.imageUrl;
  }

  const previewDir = path.join(ROOT, 'output', 'demo', MERCHANT_ID, 'previews');
  await fsp.mkdir(previewDir, {recursive: true});
  const localPreviews = [];
  for (const t of templates) {
    const local = path.join(previewDir, `${t.id}.png`);
    const res = await fetch(previewFiles[t.id]);
    await fsp.writeFile(local, Buffer.from(await res.arrayBuffer()));
    localPreviews.push(local);
  }
  const sheet = path.join(previewDir, 'contact-sheet.png');
  const sheetOk = await makeContactSheet(localPreviews, sheet);

  const chosenId = previewIds[FINAL_TEMPLATE];
  await api(base, key, 'POST', `/v1/previews/${chosenId}/approve`);
  log(`approved preview for ${FINAL_TEMPLATE}`);

  // The full render must repeat the approved request exactly (same template,
  // duration, objective and catalogue product); only previewId and callbackUrl are added.
  const previewObjective = templates.find((t) => t.id === FINAL_TEMPLATE).objectives[0];
  const finalBody = requestBody(baseBody, {
    templateId: FINAL_TEMPLATE,
    durationSeconds: TEMPLATE_DURATION,
    objective: previewObjective,
    previewId: chosenId,
    callbackUrl: HOOK_URL,
  });

  const created = await api(base, key, 'POST', '/v1/videos', finalBody, {'idempotency-key': `demo-${Date.now()}`});
  const videoId = created.json.id;
  const contentId = created.json.contentId;
  log(`full video queued: ${videoId} (contentId ${contentId})`);

  const video = await waitUntil(
    async () => {
      const r = (await api(base, key, 'GET', `/v1/videos/${videoId}`)).json;
      return r.status === 'completed' ? {done: true, result: r} : {status: r.status, progress: r.progress};
    },
    'render',
  );

  // Shopper journey: open the shoppable player, tap a variant, follow Buy Now.
  const m = await (await fetch(`${base}/v1/public/videos/${contentId}/manifest`)).json();
  const click = await fetch(`${base}/r/${contentId}/${fixture.productId}?variant=m`, {redirect: 'manual'});
  const checkout = click.headers.get('location');

  await api(base, key, 'POST', '/v1/attribution/conversions', {contentId, orderId: 'demo-order-1001', amount: 2499, currency: 'INR'});
  const attribution = (await api(base, key, 'GET', `/v1/videos/${videoId}/attribution`)).json;
  const metrics = (await api(base, key, 'GET', '/v1/metrics')).json;

  await waitUntil(
    async () => (received.length >= 1 ? {done: true, result: true} : {status: 'waiting for webhook'}),
    'webhook',
    {timeoutMs: 30000},
  );

  const outputFile = path.join(ROOT, 'output', 'demo', MERCHANT_ID, `${contentId}.mp4`);
  const probe = spawnSync(process.env.FFPROBE_PATH || 'ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate', '-of', 'csv=p=0', outputFile,
  ], {encoding: 'utf8', windowsHide: true});

  console.log('\n================ DEMO RESULT ================');
  console.log(`Video file:        ${outputFile}`);
  console.log(`Video (URL):       ${video.outputUrl}`);
  console.log(`Stream info:       ${probe.stdout.trim() || 'ffprobe unavailable'}`);
  console.log(`Player (open me):  ${video.playerUrl}`);
  console.log(`Manifest cards:    ${m.cards.map((c) => `${c.name} ${c.priceLabel}`).join(' | ')}`);
  console.log(`Buy Now (variant): ${checkout}`);
  console.log(`Attribution:       clicks=${attribution.clicks} conversions=${attribution.conversions} revenue=${attribution.revenue} ${attribution.currency}`);
  console.log(`Render timings:    render=${video.metrics.renderMs}ms total=${video.metrics.totalMs}ms est.compute=$${video.metrics.estimatedComputeCostUsd}`);
  console.log(`Metrics (merchant): completed=${metrics.completed} successRate=${metrics.successRate}`);
  console.log(`Webhook received:  ${received.map((r) => `${r.event} signature=${r.valid ? 'valid' : 'INVALID'}`).join(', ')}`);
  console.log(`Preview sheet:     ${sheetOk ? sheet : 'not generated (ffmpeg error)'}`);
  console.log(`Previews (6):      ${localPreviews.map((p) => path.basename(p)).join(', ')}`);
  console.log('=============================================\n');
  console.log('Note: the media is placeholder test footage. Swap in real Bandhani photos via the catalogue to produce client-ready output.');

  receiver.close();
  assetServer.close();
  await instance.close();
  logger.info('demo finished');
}

main()
  .then(() => {
    // Remotion's browser cleanup can warn on exit in restricted sandboxes;
    // the demo has already finished at this point.
    process.exitCode = 0;
    setTimeout(() => process.exit(0), 500).unref();
  })
  .catch((err) => {
    console.error('\n[demo] FAILED:', err.message, err.cause ? `(cause: ${err.cause.code || err.cause.message})` : '');
    process.exitCode = 1;
    setTimeout(() => process.exit(1), 500).unref();
  });
