'use strict';
// Applies the copy and facts fixes to the existing campaign without creating a new one:
//  1. rebuilds every asset's copy from the corrected facts (media untouched)
//  2. re-renders only the Instagram carousel (its price slide shows the sizes fact)
// Then keeps the review server running.
const path = require('node:path');
const fs = require('node:fs');

const ROOT = path.resolve(__dirname, '..');
const PILOT = __dirname;
const PORT = Number(process.env.PILOT_PORT || 4200);
const CAMPAIGN_ID = process.argv[2];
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  if (!CAMPAIGN_ID) throw new Error('usage: node pilot/refresh-campaign.js <campaignId>');
  const instance = await start();
  const {campaigns} = instance;
  const fixture = JSON.parse(fs.readFileSync(path.join(PILOT, 'fixtures', 'rani-pink-shirt.json'), 'utf8'));
  const {product, _source, ...rest} = fixture; // eslint-disable-line no-unused-vars
  instance.engine.upsertProduct({merchantId: 'nidhi-jain-kumar'}, fixture.productId, {...product, facts: fixture.facts});

  const refreshed = campaigns.refreshCopy(CAMPAIGN_ID);
  console.log(`[refresh] copy rebuilt for ${refreshed.assets.length} assets`);
  console.log(`[refresh] approvals now: ${refreshed.assets.map((a) => `${a.platform}=${a.approval}`).join(', ')}`);

  // Re-render only the carousel.
  const carousel = refreshed.assets.find((a) => a.platform === 'instagram-carousel');
  campaigns._patchAsset(CAMPAIGN_ID, carousel.id, {status: 'queued', approval: 'pending', error: null});
  instance.store.update('campaigns', CAMPAIGN_ID, {status: 'generating'});
  campaigns._runGeneration(CAMPAIGN_ID);
  const t0 = Date.now();
  for (;;) {
    const c = campaigns.present(CAMPAIGN_ID);
    if (c.status === 'ready' || c.status === 'needs_attention') break;
    await sleep(3000);
  }
  console.log(`[refresh] carousel re-rendered in ${Math.round((Date.now() - t0) / 1000)}s`);
  console.log(`[refresh] REVIEW ${instance.config.publicBaseUrl}/campaign/${CAMPAIGN_ID}`);

  const shutdown = async () => { await instance.close(); process.exit(0); };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((e) => { console.error('[refresh] FAILED:', e.message); process.exit(1); });
