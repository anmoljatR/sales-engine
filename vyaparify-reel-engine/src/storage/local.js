'use strict';

const fsp = require('node:fs/promises');
const path = require('node:path');
const {assertSafeKey} = require('./keys');

// Development and single-server storage. Files are served by the API at /files.
class LocalStorage {
  constructor({outputDir, publicBaseUrl, logger = null}) {
    this.outputDir = outputDir;
    this.publicBaseUrl = publicBaseUrl;
    this.logger = logger;
  }

  async put({key, filePath, contentType = 'application/octet-stream'}) {
    assertSafeKey(key);
    const dest = path.join(this.outputDir, ...key.split('/'));
    await fsp.mkdir(path.dirname(dest), {recursive: true});
    await fsp.copyFile(filePath, dest);
    const {size} = await fsp.stat(dest);
    this.logger?.debug('stored file locally', {key, bytes: size, contentType});
    return {key, url: `${this.publicBaseUrl}/files/${key}`, bytes: size};
  }
}

module.exports = {LocalStorage};
