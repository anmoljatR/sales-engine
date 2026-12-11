'use strict';
// Re-render the four campaign stills after a fix, then keep the server up for review.
// Video assets are not touched: they reuse the approved MP4.
const path = require('node:path');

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
const STILL_KINDS = new Set(['still']);

async function main() {
  if (!CAMPAIGN_ID) throw new Error('usage: node pilot/regen-campaign-stills.js <campaignId>');
  const instance = await start();
  const {campaigns} = instance;
  const before = campaigns.present(CAMPAIGN_ID);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  const stills = before.assets.filter((a) => STILL_KINDS.has(a.kind) && (!only || only.includes(a.platform)));
  console.log(`[regen] re-rendering ${stills.map((a) => a.platform).join(', ')}`);

  const t0 = Date.now();
  for (const a of stills) campaigns._patchAsset(CAMPAIGN_ID, a.id, {status: 'queued', approval: 'pending', error: null});
  instance.store.update('campaigns', CAMPAIGN_ID, {status: 'generating'});
  campaigns._runGeneration(CAMPAIGN_ID);

  for (;;) {
    const c = campaigns.present(CAMPAIGN_ID);
    if (c.status === 'ready' || c.status === 'needs_attention') break;
    await sleep(3000);
  }
  const after = campaigns.present(CAMPAIGN_ID);
  console.log(`[regen] done in ${Math.round((Date.now() - t0) / 1000)}s; status=${after.status}; cost=$${after.costUsd}`);
  console.log(`[regen] REVIEW ${instance.config.publicBaseUrl}/campaign/${CAMPAIGN_ID}`);
  for (const a of after.assets) console.log(`[regen] ${a.platform}: ${a.status}${a.error ? ' ' + a.error.code : ''}`);

  const shutdown = async () => { await instance.close(); process.exit(0); };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((e) => { console.error('[regen] FAILED:', e.message); process.exit(1); });
