'use strict';

const fs = require('node:fs');
const {assertSafeKey} = require('./keys');

// S3-compatible storage (AWS S3, Cloudflare R2, MinIO). The SDK is loaded only
// when this driver is used, so `@aws-sdk/client-s3` is an optional dependency.
class S3Storage {
  constructor({bucket, region, prefix = '', publicBaseUrl = '', client = null, logger = null}) {
    if (!bucket) throw new Error('S3_BUCKET is required when STORAGE_DRIVER=s3');
    this.bucket = bucket;
    this.region = region;
    this.prefix = prefix ? `${prefix.replace(/\/+$/, '')}/` : '';
    this.publicBaseUrl = publicBaseUrl;
    this.logger = logger;
    this._client = client;
  }

  _getClient() {
    if (!this._client) {
      const {S3Client} = require('@aws-sdk/client-s3');
      this._client = new S3Client({region: this.region});
    }
    return this._client;
  }

  async put({key, filePath, contentType = 'video/mp4'}) {
    assertSafeKey(key);
    const {PutObjectCommand} = require('@aws-sdk/client-s3');
    const objectKey = `${this.prefix}${key}`;
    const {size} = await fs.promises.stat(filePath);
    await this._getClient().send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: objectKey,
        Body: fs.createReadStream(filePath),
        ContentLength: size,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );
    this.logger?.info('uploaded to s3', {bucket: this.bucket, key: objectKey, bytes: size});
    const url = this.publicBaseUrl
      ? `${this.publicBaseUrl}/${objectKey}`
      : `https://${this.bucket}.s3.${this.region}.amazonaws.com/${objectKey}`;
    return {key: objectKey, url, bytes: size};
  }
}

module.exports = {S3Storage};
