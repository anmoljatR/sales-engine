'use strict';

const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
// REVIEW_PORT / REVIEW_DATA let a second instance run beside an existing one.
const port = process.env.REVIEW_PORT || '4300';
const dir = path.join(__dirname, process.env.REVIEW_DATA || 'data/phase3');
fs.mkdirSync(dir, {
  recursive: true
});
const dbFile = path.join(dir, 'db.json');
if (!fs.existsSync(dbFile)) fs.copyFileSync(path.join(__dirname, 'data/db.json'), dbFile);
Object.assign(process.env, {
  PORT: port,
  PUBLIC_BASE_URL: 'http://127.0.0.1:' + port,
  DATA_DIR: dir,
  DB_FILE: dbFile,
  WORK_DIR: path.join(dir, 'work'),
  OUTPUT_DIR: path.join(__dirname, 'output'),
  RENDER_CONCURRENCY: '1',
  RENDER_FRAME_CONCURRENCY: '2',
  CAMPAIGN_SNAPSHOT_PREVIEW: 'false',
  LOG_LEVEL: 'warn',
  // Local review only: the editorial cutout is read from disk.
  ALLOW_LOCAL_ASSET_PATHS: 'true',
  RENDER_MAX_ATTEMPTS: '1'
});
delete process.env.CAMPAIGN_SNAPSHOT_KEY;
const {
  start
} = require('../src/index');
(async () => {
  const app = await start();
  const fixture = require('./fixtures/rani-pink-shirt.json');
  const auth = {
    merchantId: fixture.merchantId
  };
  // Sibling listings and the editorial quote live in a separate fixture.
  const collection = require('./fixtures/rani-pink-collection.json');
  app.engine.upsertProduct(auth, fixture.productId, {
    ...fixture.product,
    relatedProducts: collection.relatedProducts,
    editorial: { cutoutUrl: path.join(__dirname, 'design/luxury-editorial/assets/cutout.png') },
    facts: { ...fixture.facts, ...collection.facts, ...(app.store?.get('campaigns', 'cmp_vQPlLcUMhCaNbYs-')?.claudeCopy || {}) }
  });
  const campaignId = 'cmp_vQPlLcUMhCaNbYs-';
  console.log('Review: http://127.0.0.1:' + port + '/campaign/' + campaignId);
  const options = app.campaigns.templateOptions(auth, campaignId);
  console.log(JSON.stringify(options.templates.map(t => ({
    code: t.code,
    eligible: t.eligible,
    reasons: t.reasons
  }))));
  for (const t of options.templates) {
    if (t.eligible && !t.preview) {
      const p = app.campaigns.createTemplatePreview(auth, campaignId, {
        templateId: t.id,
        durationSeconds: t.durations.includes(15) ? 15 : t.durations.at(-1),
        // Editorial and colour stories carry their own titles.
        copy: ['luxury-editorial', 'crafted-perfection', 'festive-edit', 'lifestyle-edit'].includes(t.id) ? { cta: 'Shop the shirt' } : t.id === 'fashion-editorial' ? { cta: 'Shop the story' } : t.id === 'colour-symphony' ? { cta: 'Shop the colours' } : fixture.copy
      });
      console.log('Queued ' + t.code + ' ' + p.id);
    }
  }
  const timer = setInterval(async () => {
    const report = app.campaigns.templateOptions(auth, campaignId);
    console.log(JSON.stringify(report.templates.map(t => ({
      code: t.code,
      status: t.preview?.status || 'ineligible',
      metrics: t.preview?.metrics,
      error: t.preview?.error
    }))));
    if (report.templates.every(t => !t.eligible || ['completed', 'failed', 'approved'].includes(t.preview?.status))) {
      clearInterval(timer);
      fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify(report, null, 2));
      console.log('Preview run finished. Server remains available. No previews were approved.');
    }
  }, 15000);
  process.on('SIGINT', async () => {
    clearInterval(timer);
    await app.close();
    process.exit(0);
  });
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
