'use strict';

const {loadConfig} = require('./config');
const {createLogger} = require('./logger');
const {JobStore} = require('./engine/jobStore');
const {JobQueue} = require('./engine/queue');
const {VideoEngine} = require('./engine/engine');
const {RenderWorker} = require('./engine/worker');
const {WebhookDispatcher} = require('./engine/webhooks');
const {loadTemplates} = require('./templates/registry');
const {Ffmpeg} = require('./render/ffmpeg');
const {AssetPipeline} = require('./render/assets');
const {createProcessRenderer} = require('./render/process-renderer');
const {createStorage} = require('./storage');
const {CampaignService} = require('./campaign/service');

// Wires the engine together. Every collaborator can be replaced in tests.
function createContainer(overrides = {}) {
  const config = overrides.config || loadConfig();
  const logger = overrides.logger || createLogger({level: config.logLevel});
  const store = overrides.store || new JobStore({file: config.dbFile, logger});
  const templates = overrides.templates || loadTemplates();
  const ffmpeg = overrides.ffmpeg === undefined ? new Ffmpeg({ffmpegPath: config.ffmpegPath, ffprobePath: config.ffprobePath}) : overrides.ffmpeg;
  const assets = overrides.assets || new AssetPipeline({ffmpeg, security: config.security, fetchImpl: overrides.fetchImpl, logger});
  const storage = overrides.storage || createStorage(config, {logger, s3Client: overrides.s3Client});
  // Each render runs in its own child process (see render/process-renderer.js).
  const renderer =
    overrides.renderer ||
    createProcessRenderer({
      entryPoint: config.entryPoint,
      frameConcurrency: config.render.frameConcurrency,
      timeoutMs: config.render.timeoutMs,
      logger,
    });
  const webhooks = new WebhookDispatcher({
    ...config.webhooks,
    fetchImpl: overrides.webhookFetch || fetch,
    sleep: overrides.sleep,
    logger,
  });

  const worker = new RenderWorker({config, store, renderer, storage, assets, ffmpeg, webhooks, logger, now: overrides.now});
  const queue = new JobQueue({concurrency: config.render.concurrency, handler: (id) => worker.handle(id), logger});
  worker.queue = queue;

  const engine = new VideoEngine({config, store, templates, queue, logger});

  const c = {config, logger, store, templates, queue, worker, engine, renderer, storage, ffmpeg, webhooks};
  c.campaigns = new CampaignService({container: c});
  return c;
}

module.exports = {createContainer};
