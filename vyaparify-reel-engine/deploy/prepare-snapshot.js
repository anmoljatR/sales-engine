'use strict';

// Builds the encrypted campaign seed for the free preview host:
//   node deploy/prepare-snapshot.js
// It holds the campaign plus the latest video and marketing formats of every
// curated template. The host has little memory and Git limits file size, so the
// seed carries lighter copies (re-encoded video, JPEG images). Originals are
// only read. Needs ffmpeg on PATH.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const {execFileSync} = require('node:child_process');
const {LIBRARY} = require('../src/templates/library');

const root = path.resolve(__dirname, '..');
const BASE = 'https://sales-engine.netlify.app';
const dbFile = process.env.SNAPSHOT_DB || 'pilot/data/phase3-flagship/db.json';
const db = JSON.parse(fs.readFileSync(path.join(root, dbFile), 'utf8'));
const id = 'cmp_vQPlLcUMhCaNbYs-';
const campaign = db.campaigns[id];
if (!campaign || campaign.status !== 'ready') throw new Error('Ready campaign not found');
const job = db.jobs[campaign.videoJobId];
if (job.status !== 'completed') throw new Error('Campaign video is not completed');
const filter = (collection, fn) => Object.fromEntries(Object.entries(db[collection] || {}).filter(([, value]) => fn(value)));

const mine = Object.values(db.previews || {})
  .filter((p) => p.campaignId === id && p.outputUrl && ['completed', 'approved'].includes(p.status))
  .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
const previews = {};
for (const template of LIBRARY) {
  for (const marketing of [false, true]) {
    const latest = mine.find((p) => p.templateId === template.id && (p.format === 'marketing') === marketing);
    if (!latest) continue;
    // Render inputs hold local file paths and are not needed to view a finished preview.
    const {inputProps, renderToken, ...record} = latest;
    previews[record.id] = record;
  }
}

const productKey = campaign.merchantId + ':' + campaign.productId;
const product = JSON.parse(JSON.stringify(db.products[productKey]));
if (product.editorial?.cutoutUrl) product.editorial.cutoutUrl = 'cutout.png';

const seedDb = {
  jobs: {[job.id]: job},
  previews,
  contentIds: filter('contentIds', (value) => value.jobId === job.id),
  products: {[productKey]: product},
  merchants: {[campaign.merchantId]: db.merchants[campaign.merchantId]},
  apiKeys: filter('apiKeys', (value) => value.merchantId === campaign.merchantId),
  idempotency: {},
  attributionEvents: {},
  conversions: {},
  campaigns: {[id]: campaign},
};

const urls = new Set(campaign.assets.flatMap((asset) => asset.mediaUrls).concat(job.outputUrl));
for (const p of Object.values(previews)) {
  [p.outputUrl, p.posterUrl, ...(p.assets || []).map((a) => a.url)].filter(Boolean).forEach((u) => urls.add(u));
}

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'vy-seed-'));
const renamed = new Map();
const isTemplateMedia = (key) => key.includes('/previews/') || key.startsWith('f09/');
const files = [...urls]
  .filter((url) => url.includes('/files/'))
  .map((url) => {
    let key = decodeURIComponent(new URL(url).pathname.slice('/files/'.length));
    if (key.includes('..') || path.isAbsolute(key)) throw new Error('Invalid media key');
    let source = path.join(root, 'pilot/output', key);
    if (isTemplateMedia(key)) {
      const out = path.join(work, String(renamed.size));
      if (key.endsWith('.mp4')) {
        execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', source, '-vf', 'scale=720:1280', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', `${out}.mp4`]);
        source = `${out}.mp4`;
        renamed.set(key, key);
      } else if (key.endsWith('.png')) {
        execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', source, '-q:v', '5', `${out}.jpg`]);
        source = `${out}.jpg`;
        const next = key.replace(/\.png$/, '.jpg');
        renamed.set(key, next);
        key = next;
      }
    }
    return {key, data: fs.readFileSync(source)};
  });
fs.rmSync(work, {recursive: true, force: true});

let text = JSON.stringify(seedDb).replace(/http:\/\/(?:127\.0\.0\.1|localhost):\d+/g, BASE);
for (const [from, to] of renamed) if (from !== to) text = text.split(from).join(to);

const keyPath = path.join(root, 'pilot/data/snapshot-key.txt');
const key = fs.existsSync(keyPath) ? Buffer.from(fs.readFileSync(keyPath, 'utf8').trim(), 'hex') : crypto.randomBytes(32);
if (!fs.existsSync(keyPath)) fs.writeFileSync(keyPath, key.toString('hex'), {mode: 0o600});
const iv = crypto.randomBytes(12);
const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
const header = Buffer.from(JSON.stringify({version: 2, db: JSON.parse(text), files: files.map((f) => ({key: f.key, size: f.data.length}))}));
const length = Buffer.alloc(4);
length.writeUInt32BE(header.length);
const plain = Buffer.concat([length, header, ...files.map((f) => f.data)]);
const ciphertext = Buffer.concat([cipher.update(zlib.gzipSync(plain)), cipher.final()]);
const output = path.join(root, 'src/deployment/campaign.snapshot');
fs.writeFileSync(output, Buffer.concat([iv, cipher.getAuthTag(), ciphertext]));
console.log(JSON.stringify({campaign: id, previews: Object.keys(previews).length, files: files.length, encryptedMB: +(fs.statSync(output).size / 1048576).toFixed(1)}));
