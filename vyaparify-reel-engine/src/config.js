'use strict';

const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

function readString(env, name, fallback) {
  const v = env[name];
  return v === undefined || v === '' ? fallback : v;
}

function readNumber(env, name, fallback) {
  const raw = readString(env, name, undefined);
  if (raw === undefined) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) throw new Error(`Environment variable ${name} must be a number, got "${raw}"`);
  return n;
}

function readBool(env, name, fallback) {
  const raw = readString(env, name, undefined);
  if (raw === undefined) return fallback;
  return /^(1|true|yes|on)$/i.test(raw);
}

// Builds the full runtime configuration from environment variables.
// Pass a custom env object in tests.
function loadConfig(env = process.env) {
  const port = readNumber(env, 'PORT', 4000);
  const dataDir = path.resolve(ROOT, readString(env, 'DATA_DIR', './data'));
  const outputDir = path.resolve(ROOT, readString(env, 'OUTPUT_DIR', './output'));
  const workDir = path.resolve(ROOT, readString(env, 'WORK_DIR', './data/work'));
  const publicBaseUrl = readString(env, 'PUBLIC_BASE_URL', `http://localhost:${port}`).replace(/\/+$/, '');

  return {
    root: ROOT,
    env: readString(env, 'NODE_ENV', 'development'),
    host: readString(env, 'HOST', '0.0.0.0'),
    port,
    publicBaseUrl,
    snapshotPreview: readBool(env, 'CAMPAIGN_SNAPSHOT_PREVIEW', false),
    // Remotion fetches assets from this base URL during rendering. It is the
    // same process, so loopback is correct unless the renderer runs elsewhere.
    renderAssetBaseUrl: readString(env, 'RENDER_ASSET_BASE_URL', `http://127.0.0.1:${port}`).replace(/\/+$/, ''),
    dataDir,
    outputDir,
    workDir,
    // Set DB_FILE to an empty string to keep state in memory (tests).
    dbFile: env.DB_FILE === '' ? null : path.resolve(ROOT, readString(env, 'DB_FILE', path.join(dataDir, 'db.json'))),
    entryPoint: path.join(ROOT, 'src', 'remotion', 'index.jsx'),
    playerDir: path.join(ROOT, 'player'),

    storage: {
      driver: readString(env, 'STORAGE_DRIVER', 'local'),
      s3Bucket: readString(env, 'S3_BUCKET', ''),
      s3Region: readString(env, 'S3_REGION', 'ap-south-1'),
      s3Prefix: readString(env, 'S3_PREFIX', 'reels'),
      s3PublicBaseUrl: readString(env, 'S3_PUBLIC_BASE_URL', '').replace(/\/+$/, ''),
    },

    render: {
      concurrency: readNumber(env, 'RENDER_CONCURRENCY', 2),
      frameConcurrency: readNumber(env, 'RENDER_FRAME_CONCURRENCY', 2),
      maxAttempts: readNumber(env, 'RENDER_MAX_ATTEMPTS', 3),
      retryBaseMs: readNumber(env, 'RENDER_RETRY_BASE_MS', 5000),
      timeoutMs: readNumber(env, 'RENDER_TIMEOUT_MS', 600000),
    },

    ffmpegPath: readString(env, 'FFMPEG_PATH', 'ffmpeg'),
    ffprobePath: readString(env, 'FFPROBE_PATH', 'ffprobe'),

    webhooks: {
      maxAttempts: readNumber(env, 'WEBHOOK_MAX_ATTEMPTS', 5),
      baseDelayMs: readNumber(env, 'WEBHOOK_BASE_DELAY_MS', 2000),
      timeoutMs: readNumber(env, 'WEBHOOK_TIMEOUT_MS', 10000),
    },

    security: {
      allowPrivateAssetUrls: readBool(env, 'ALLOW_PRIVATE_ASSET_URLS', false),
      allowLocalAssetPaths: readBool(env, 'ALLOW_LOCAL_ASSET_PATHS', false),
      allowHttpCallbacks: readBool(env, 'ALLOW_HTTP_CALLBACKS', false),
      requireApprovedPreview: readBool(env, 'REQUIRE_APPROVED_PREVIEW', false),
    },

    // Rough compute cost per second of render time. Set to your real instance price.
    cost: {
      computePerSecondUsd: readNumber(env, 'COST_COMPUTE_PER_SECOND_USD', 0.0005),
    },

    logLevel: readString(env, 'LOG_LEVEL', 'info'),
  };
}

module.exports = { loadConfig, ROOT };
