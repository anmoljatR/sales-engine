'use strict';

const {LocalStorage} = require('./local');
const {S3Storage} = require('./s3');

// Builds the storage adapter named by config.storage.driver.
// Both adapters expose: put({key, filePath, contentType}) -> {key, url, bytes}
function createStorage(config, {logger = null, s3Client} = {}) {
  const driver = config.storage.driver;
  if (driver === 'local') {
    return new LocalStorage({outputDir: config.outputDir, publicBaseUrl: config.publicBaseUrl, logger});
  }
  if (driver === 's3') {
    return new S3Storage({
      bucket: config.storage.s3Bucket,
      region: config.storage.s3Region,
      prefix: config.storage.s3Prefix,
      publicBaseUrl: config.storage.s3PublicBaseUrl,
      client: s3Client,
      logger,
    });
  }
  throw new Error(`Unknown STORAGE_DRIVER "${driver}" (expected local or s3)`);
}

module.exports = {createStorage};
