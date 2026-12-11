'use strict';
// Approve a product-specific preview and render its final MP4.
// Usage: node pilot/render-final.js <templateId> [fixturePath]
const path = require('node:path');
const fs = require('node:fs');
const {spawnSync} = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const PILOT = __dirname;
const PORT = Number(process.env.PILOT_PORT || 4200);
const BASE = `http://127.0.0.1:${PORT}`;
const TEMPLATE = process.argv[2] || 'cinematic-reveal';
const fixturePath = path.resolve(PILOT, process.argv[3] || 'fixtures/rani-pink-shirt.json');

Object.assign(process.env, {
  PORT: String(PORT),
  PUBLIC_BASE_URL: BASE,
  DATA_DIR: path.join(PILOT, 'data'),
  DB_FILE: path.join(PILOT, 'data', 'db.json'),
  WORK_DIR: path.join(PILOT, 'data', 'work'),
  OUTPUT_DIR: path.join(PILOT, 'output'),
  LOG_LEVEL: 'warn',
});
const {start} = require(path.join(ROOT, 'src', 'index'));

const key = fs.readFileSync(path.join(PILOT, 'data', 'merchant-key.txt'), 'utf8').trim();
const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
const {product, _source, ...baseBody} = fixture; // eslint-disable-line no-unused-vars
const HEADLINE = (fixture.copy && fixture.copy.headline) || product.name;

async function api(method, p, body) {
  const res = await fetch(BASE + p, {method, headers: {'content-type': 'application/json', authorization: `Bearer ${key}`}, body: body === undefined ? undefined : JSON.stringify(body)});
  return {status: res.status, json: await res.json().catch(() => null)};
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const instance = await start();
  const {store} = instance;
  try {
    const preview = store.list('previews', (p) =>
      p.templateId === TEMPLATE &&
      p.merchantId === fixture.merchantId &&
      p.productId === fixture.productId
    ).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    if (!preview) throw new Error(`no ${TEMPLATE} preview found for product ${fixture.productId}`);
    if (preview.status !== 'completed') throw new Error(`preview ${preview.id} is ${preview.status}, not completed`);
    console.log(`[final] preview ${preview.id} status=${preview.status}`);

    const ap = await api('POST', `/v1/previews/${preview.id}/approve`);
    if (ap.status !== 200) throw new Error(`preview approval failed: ${JSON.stringify(ap.json)}`);
    console.log(`[final] approve -> ${ap.status} ${ap.json.status}`);

    const body = {...baseBody, templateId: TEMPLATE, durationSeconds: 15, objective: preview.inputProps.objective, copy: {...fixture.copy, headline: HEADLINE}, previewId: preview.id};
    const created = await api('POST', '/v1/videos', body);
    if (created.status !== 202) throw new Error(`create failed: ${JSON.stringify(created.json)}`);
    const id = created.json.id;
    console.log(`[final] video ${id} contentId=${created.json.contentId} queued`);

    let last = '';
    let v;
    for (;;) {
      v = (await api('GET', `/v1/videos/${id}`)).json;
      if (v.status !== last) { console.log(`[final] status: ${v.status} ${v.progress ? Math.round(v.progress * 100) + '%' : ''}`); last = v.status; }
      if (v.status === 'completed' || v.status === 'failed') break;
      await sleep(2000);
    }
    if (v.status === 'failed') throw new Error(`render failed: ${JSON.stringify(v.error)}`);

    // Validate the file
    const file = path.join(PILOT, 'output', 'nidhi-jain-kumar', `${v.contentId}.mp4`);
    const probe = spawnSync(process.env.FFPROBE_PATH || 'ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate,codec_name,pix_fmt', '-show_entries', 'format=duration,size', '-of', 'json', file], {encoding: 'utf8'});
    const info = JSON.parse(probe.stdout);
    console.log('[final] ffprobe:', JSON.stringify({stream: info.streams[0], format: info.format}));

    // Output URL, player and manifest
    const head = await fetch(v.outputUrl, {method: 'HEAD'});
    console.log(`[final] outputUrl ${v.outputUrl} -> HTTP ${head.status} ${head.headers.get('content-type')} ${head.headers.get('content-length')} bytes`);
    const player = await fetch(v.playerUrl);
    const playerHtml = await player.text();
    console.log(`[final] playerUrl ${v.playerUrl} -> HTTP ${player.status}, has player script: ${playerHtml.includes('player-assets/player.js')}`);
    const man = await fetch(`${BASE}/v1/public/videos/${v.contentId}/manifest`);
    const manifest = await man.json();
    console.log(`[final] manifest -> HTTP ${man.status}: ${JSON.stringify({videoUrl: manifest.videoUrl, cards: manifest.cards.map((c) => ({name: c.name, priceLabel: c.priceLabel, compareAtLabel: c.compareAtLabel, image: c.image, buyUrl: c.buyUrl, variants: c.variants})), cues: manifest.cues})}`);
    console.log(`[final] metrics: ${JSON.stringify(v.metrics)}`);
    console.log(`[final] webhookDeliveries: ${JSON.stringify(v.webhookDeliveries)}`);
    console.log(`[final] FILE ${file}`);
  } finally {
    await instance.close();
  }
}

main().then(() => { process.exitCode = 0; setTimeout(() => process.exit(0), 300).unref(); })
  .catch((e) => { console.error('[final] FAILED:', e.message); process.exitCode = 1; setTimeout(() => process.exit(1), 300).unref(); });
