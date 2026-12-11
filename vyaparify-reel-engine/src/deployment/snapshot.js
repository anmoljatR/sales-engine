'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');

// Authenticated encrypted seed: no credentials or campaign records are stored in plaintext in Git.
async function restoreSnapshot(config, env = process.env, file = path.join(__dirname, 'campaign.snapshot')) {
  if (!env.CAMPAIGN_SNAPSHOT_KEY) return false;
  if (!/^[a-f0-9]{64}$/i.test(env.CAMPAIGN_SNAPSHOT_KEY)) throw new Error('Invalid campaign snapshot key format');
  if (!config.dbFile) throw new Error('Campaign snapshot requires a database file');
  const encrypted = await fs.readFile(file);
  const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(env.CAMPAIGN_SNAPSHOT_KEY, 'hex'), encrypted.subarray(0, 12));
  decipher.setAuthTag(encrypted.subarray(12, 28));
  const compressed = Buffer.concat([decipher.update(encrypted.subarray(28)), decipher.final()]);
  const seed = JSON.parse(zlib.gunzipSync(compressed, {maxOutputLength: 128 * 1024 * 1024}).toString('utf8'));
  if (seed.version !== 1 || !seed.db || !Array.isArray(seed.files)) throw new Error('Invalid campaign snapshot');
  const outputRoot = path.resolve(config.outputDir);
  // Validate every destination before writing anything.
  const files = seed.files.map(({key, data}) => {
    if (typeof key !== 'string' || !/^[a-zA-Z0-9_./-]+$/.test(key) || key.split('/').some(p => !p || p === '.' || p === '..')) throw new Error('Invalid snapshot media path');
    const destination = path.resolve(outputRoot, key);
    if (!destination.startsWith(outputRoot + path.sep)) throw new Error('Snapshot path outside output directory');
    return {destination, data};
  });
  for (const {destination, data} of files) {
    await fs.mkdir(path.dirname(destination), {recursive: true});
    await fs.writeFile(destination, Buffer.from(data, 'base64'), {flag: 'wx'}).catch(err => { if (err.code !== 'EEXIST') throw err; });
  }
  await fs.mkdir(path.dirname(config.dbFile), {recursive: true});
  // Existing edits are preserved for the lifetime of this instance.
  const tmp = config.dbFile + '.seed.tmp';
  await fs.writeFile(tmp, JSON.stringify(seed.db), {mode: 0o600});
  try { await fs.link(tmp, config.dbFile); }
  catch (err) { if (err.code !== 'EEXIST') throw err; }
  finally { await fs.unlink(tmp); }
  return true;
}
module.exports = {restoreSnapshot};