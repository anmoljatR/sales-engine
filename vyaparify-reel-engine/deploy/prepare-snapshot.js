'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const root = path.resolve(__dirname, '..');
const db = JSON.parse(fs.readFileSync(path.join(root, 'pilot/data/db.json'), 'utf8'));
const id = 'cmp_vQPlLcUMhCaNbYs-';
const campaign = db.campaigns[id];
if (!campaign || campaign.status !== 'ready') throw new Error('Ready campaign not found');
const job = db.jobs[campaign.videoJobId];
if (job.status !== 'completed') throw new Error('Campaign video is not completed');
const filter = (collection, fn) => Object.fromEntries(Object.entries(db[collection] || {}).filter(([, value]) => fn(value)));
const seedDb = {
  jobs: {[job.id]: job}, previews: {},
  contentIds: filter('contentIds', value => value.jobId === job.id),
  products: filter('products', value => value.merchantId === campaign.merchantId),
  merchants: {[campaign.merchantId]: db.merchants[campaign.merchantId]},
  apiKeys: filter('apiKeys', value => value.merchantId === campaign.merchantId),
  idempotency: {}, attributionEvents: {}, conversions: {}, campaigns: {[id]: campaign}
};
// Product records may not contain merchantId: their dictionary key is merchant-scoped.
seedDb.products = Object.fromEntries(Object.entries(db.products).filter(([key]) => key === campaign.merchantId + ':' + campaign.productId));
const urls = [...new Set(campaign.assets.flatMap(asset => asset.mediaUrls).concat(job.outputUrl).filter(url => url.includes('/files/')))];
const files = urls.map(url => {
  const key = decodeURIComponent(new URL(url).pathname.slice('/files/'.length));
  if (key.includes('..') || path.isAbsolute(key)) throw new Error('Invalid media key');
  return {key, data: fs.readFileSync(path.join(root, 'pilot/output', key)).toString('base64')};
});
const migratedDb = JSON.parse(JSON.stringify(seedDb).replace(/http:\/\/(?:127\.0\.0\.1|localhost):\d+/g, 'https://sales-engine.netlify.app'));
const keyPath = path.join(root, 'pilot/data/snapshot-key.txt');
const key = fs.existsSync(keyPath) ? Buffer.from(fs.readFileSync(keyPath, 'utf8').trim(), 'hex') : crypto.randomBytes(32);
if (!fs.existsSync(keyPath)) fs.writeFileSync(keyPath, key.toString('hex'), {mode: 0o600});
const iv = crypto.randomBytes(12);
const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
const ciphertext = Buffer.concat([cipher.update(zlib.gzipSync(JSON.stringify({version: 1, db: migratedDb, files}))), cipher.final()]);
const output = path.join(root, 'src/deployment/campaign.snapshot');
fs.writeFileSync(output, Buffer.concat([iv, cipher.getAuthTag(), ciphertext]));
console.log(JSON.stringify({campaign: id, assets: campaign.assets.length, files: files.length, encryptedBytes: fs.statSync(output).size}));