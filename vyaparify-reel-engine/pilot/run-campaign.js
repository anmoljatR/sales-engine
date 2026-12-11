'use strict';
// Create a product campaign from its approved Reel and keep the review server open.
// Usage: node pilot/run-campaign.js fixtures/<product>.json
const path = require('node:path');
const fs = require('node:fs');

const ROOT = path.resolve(__dirname, '..');
const PILOT = __dirname;
const PORT = Number(process.env.PILOT_PORT || 4200);
const MERCHANT = 'nidhi-jain-kumar';
Object.assign(process.env, {
  PORT: String(PORT),
  PUBLIC_BASE_URL: `http://127.0.0.1:${PORT}`,
  DATA_DIR: path.join(PILOT, 'data'),
  DB_FILE: path.join(PILOT, 'data', 'db.json'),
  WORK_DIR: path.join(PILOT, 'data', 'work'),
  OUTPUT_DIR: path.join(PILOT, 'output'),
  LOG_LEVEL: 'warn',
});
const {start} = require(path.join(ROOT, 'src', 'index'));
const fixturePath = path.resolve(PILOT, process.argv[2] || 'fixtures/rani-pink-shirt.json');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const instance = await start();
  const {engine, campaigns} = instance;
  const auth = {merchantId: MERCHANT};
  const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
  const {product, _source, ...rest} = fixture; // eslint-disable-line no-unused-vars

  // Attach verified storefront facts to the catalogue product (campaign copy uses only these).
  engine.upsertProduct(auth, fixture.productId, {...product, facts: fixture.facts});
  console.log(`[campaign] catalogue facts attached to ${fixture.productId}`);

  const created = campaigns.create(auth, {merchantId: MERCHANT, productId: fixture.productId, objective: 'conversion'});
  console.log(`[campaign] created ${created.id} from video ${created.videoContentId}; generating…`);

  const t0 = Date.now();
  let last = '';
  for (;;) {
    const c = campaigns.present(created.id);
    const line = c.assets.map((a) => `${a.platform}:${a.status}`).join(' ');
    if (line !== last) { console.log(`[campaign] ${Math.round((Date.now() - t0) / 1000)}s ${line}`); last = line; }
    if (c.status === 'ready' || c.status === 'needs_attention') break;
    await sleep(3000);
  }
  const final = campaigns.present(created.id);
  console.log(`[campaign] status=${final.status} generation=${Math.round(final.generationMs / 1000)}s render cost=$${final.costUsd}`);
  console.log(`[campaign] REVIEW ${instance.config.publicBaseUrl}/campaign/${final.id}`);
  console.log(`[campaign] assets ${JSON.stringify(final.assets.map((a) => ({platform: a.platform, status: a.status, renderMs: a.renderMs, mediaUrls: a.mediaUrls.length, error: a.error})))}`);

  const shutdown = async () => { await instance.close(); process.exit(0); };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((e) => { console.error('[campaign] FAILED:', e.message); process.exit(1); });
