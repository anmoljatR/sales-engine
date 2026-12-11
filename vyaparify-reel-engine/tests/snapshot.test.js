'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const {restoreSnapshot} = require('../src/deployment/snapshot');
async function fixture(t, mediaKey = 'merchant/photo.png') {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'campaign-seed-'));
  t.after(() => fs.rm(root, {recursive: true, force: true}));
  const key = crypto.randomBytes(32), iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(zlib.gzipSync(JSON.stringify({version: 1, db: {campaigns: {sample: {status: 'ready'}}}, files: [{key: mediaKey, data: Buffer.from('image').toString('base64')}]}))), cipher.final()]);
  const file = path.join(root, 'seed');
  await fs.writeFile(file, Buffer.concat([iv, cipher.getAuthTag(), encrypted]));
  return {config: {dbFile: path.join(root, 'data/db.json'), outputDir: path.join(root, 'media')}, env: {CAMPAIGN_SNAPSHOT_KEY: key.toString('hex')}, file};
}
test('snapshot restores media and database, and preserves subsequent edits', async t => {
  const f = await fixture(t);
  await restoreSnapshot(f.config, f.env, f.file);
  assert.equal(JSON.parse(await fs.readFile(f.config.dbFile)).campaigns.sample.status, 'ready');
  assert.equal(await fs.readFile(path.join(f.config.outputDir, 'merchant/photo.png'), 'utf8'), 'image');
  await fs.writeFile(f.config.dbFile, '{"edited":true}');
  await restoreSnapshot(f.config, f.env, f.file);
  assert.deepEqual(JSON.parse(await fs.readFile(f.config.dbFile)), {edited: true});
});
test('wrong decryption key fails before writing data', async t => {
  const f = await fixture(t);
  await assert.rejects(restoreSnapshot(f.config, {CAMPAIGN_SNAPSHOT_KEY: crypto.randomBytes(32).toString('hex')}, f.file));
  await assert.rejects(fs.access(f.config.dbFile));
});
test('snapshot rejects media traversal before writing', async t => {
  const f = await fixture(t, '../outside.png');
  await assert.rejects(restoreSnapshot(f.config, f.env, f.file), /Invalid snapshot media path/);
  await assert.rejects(fs.access(f.config.dbFile));
});