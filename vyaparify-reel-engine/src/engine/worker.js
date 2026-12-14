'use strict';

const fsp = require('node:fs/promises');
const path = require('node:path');
const {isRetryable, TransientError} = require('../errors');
const {newRenderToken} = require('./ids');
const {estimateComputeCostUsd} = require('./metrics');
const {FPS} = require('../templates/shared/timing');
const {FORMATS, formatSpec} = require('../formats/formats');

const TERMINAL = new Set(['completed', 'failed', 'cancelled', 'approved']);

// Runs one unit of work: a video render (ids "vid_...") or a preview still
// ("prv_..."). Owns status transitions, retries, webhooks and metrics.
class RenderWorker {
  constructor({config, store, renderer, storage, assets, ffmpeg, webhooks, logger, now = () => Date.now()}) {
    this.config = config;
    this.store = store;
    this.renderer = renderer;
    this.storage = storage;
    this.assets = assets;
    this.ffmpeg = ffmpeg;
    this.webhooks = webhooks;
    this.logger = logger;
    this.now = now;
    this.queue = null; // set by the container after the queue is built
    this._webhookTasks = new Set();
  }

  async handle(id) {
    const isPreview = id.startsWith('prv_');
    return this._process(isPreview ? 'previews' : 'jobs', id);
  }

  async _process(collection, id) {
    const record = this.store.get(collection, id);
    if (!record || TERMINAL.has(record.status)) return;
    if (record.status !== 'queued') {
      this.logger.warn('skipping job that is not queued', {id, status: record.status});
      return;
    }

    const isPreview = collection === 'previews';
    const attempt = (record.attempts || 0) + 1;
    const startedAt = this.now();
    const workDir = path.join(this.config.workDir, id);
    const renderToken = record.renderToken || newRenderToken();
    let stage = 'preparing';

    const queueWaitMs = record.enqueuedAt ? Math.max(0, startedAt - Date.parse(record.enqueuedAt)) : null;
    this._patch(collection, id, {
      status: 'preparing',
      attempts: attempt,
      renderToken,
      lastAttemptAt: iso(startedAt),
      nextAttemptAt: null,
      queueWaitMs,
    });

    try {
      const prepStart = this.now();
      const {inputProps} = await this.assets.prepare({
        inputProps: record.inputProps,
        workDir,
        jobId: id,
        renderToken,
        renderAssetBaseUrl: this.config.renderAssetBaseUrl,
      });
      const prepareMs = this.now() - prepStart;

      stage = 'rendering';
      const rendering = this._patch(collection, id, {status: 'rendering', progress: 0});
      if (!isPreview) this._notify(rendering, 'video.rendering');
      if (isPreview && record.format === 'marketing') {
        await this._renderFormats({id, record, inputProps, workDir, startedAt, prepareMs});
        return;
      }
      const videoPreview = isPreview && record.format === 'video';
      const outputPath = path.join(workDir, isPreview && !videoPreview ? 'preview.png' : 'output.mp4');
      const renderStart = this.now();
      let lastReported = -1;
      const renderJob = isPreview && !videoPreview
        ? this.renderer.still({
            templateId: record.templateId,
            inputProps,
            outputPath,
            frame: Math.round(record.durationSeconds * FPS * (record.previewAt ?? 0.45)),
          })
        : this.renderer.render({
            templateId: record.templateId,
            inputProps,
            outputPath,
            onProgress: (p) => {
              const pct = Math.floor(p * 100);
              if (pct >= lastReported + 5) {
                lastReported = pct;
                this._patch(collection, id, {progress: p});
              }
            },
          });
      const renderResult = await withTimeout(renderJob, this.config.render.timeoutMs, 'render timed out');
      const renderMs = this.now() - renderStart;

      let verifiedDurationSec = null;
      if (!isPreview || videoPreview) {
        verifiedDurationSec = await this._verifyDuration(outputPath, record.durationSeconds);
      }

      stage = 'uploading';
      this._patch(collection, id, {status: 'uploading', progress: 1});
      const uploadStart = this.now();
      const storageKey = isPreview
        ? `${record.merchantId}/previews/${id}.${videoPreview ? 'mp4' : 'png'}`
        : `${record.merchantId}/${record.contentId}.mp4`;
      const stored = await this.storage.put({
        key: storageKey,
        filePath: outputPath,
        contentType: isPreview && !videoPreview ? 'image/png' : 'video/mp4',
      });
      const uploadMs = this.now() - uploadStart;

      let posterUrl = null;
      if (videoPreview) {
        const poster = path.join(workDir, 'poster.png');
        await this.renderer.still({templateId: record.templateId, inputProps, outputPath: poster, frame: Math.round(record.durationSeconds * FPS * (record.previewAt ?? 0.45))});
        const image = await this.storage.put({key: record.merchantId + '/previews/' + id + '.png', filePath: poster, contentType: 'image/png'});
        posterUrl = image.url;
      }
      const totalMs = this.now() - startedAt;
      const metrics = {
        queueWaitMs,
        resourceUsage: renderResult?.resourceUsage || null,
        prepareMs,
        renderMs,
        uploadMs,
        totalMs,
        outputBytes: stored.bytes,
        verifiedDurationSec,
        estimatedComputeCostUsd: estimateComputeCostUsd(renderMs + prepareMs, this.config.cost.computePerSecondUsd),
        attempts: attempt,
      };

      const completedAt = iso(this.now());
      const completed = this._patch(collection, id, {
        status: 'completed',
        progress: 1,
        outputUrl: stored.url,
        posterUrl,
        storageKey: stored.key,
        metrics,
        error: null,
        completedAt,
      });

      this.logger.info(isPreview ? 'preview completed' : 'video completed', {id, renderMs, totalMs, attempt});
      if (!isPreview) this._notify(completed, 'video.completed');
    } catch (err) {
      await this._handleFailure({collection, id, err, attempt, stage});
    } finally {
      await fsp.rm(workDir, {recursive: true, force: true}).catch(() => {});
    }
  }

  // Every static marketing format of one template, stored together as one preview
  // that a person approves. No video is rendered here.
  async _renderFormats({id, record, inputProps, workDir, startedAt, prepareMs}) {
    const items = Object.entries(FORMATS).flatMap(([format, spec]) =>
      Array.from({length: spec.slides || 1}, (_, slide) => {
        const name = spec.slides ? `${format}-${slide + 1}` : format;
        return {name, format, slide, ...formatSpec(format, record.templateId), templateId: 'template-format', inputProps: {...inputProps, format, slide}, outputPath: path.join(workDir, `${name}.png`)};
      }),
    );
    const renderStart = this.now();
    const render = this.renderer.stills
      ? this.renderer.stills({items: items.map(({templateId, inputProps: props, outputPath}) => ({templateId, inputProps: props, outputPath}))})
      : (async () => {
          for (const item of items) await this.renderer.still({...item, frame: 0});
        })();
    await withTimeout(render, this.config.render.timeoutMs, 'format render timed out');
    const renderMs = this.now() - renderStart;
    const assets = [];
    let outputBytes = 0;
    for (const item of items) {
      const stored = await this.storage.put({key: `${record.merchantId}/previews/${id}-${item.name}.png`, filePath: item.outputPath, contentType: 'image/png'});
      outputBytes += stored.bytes;
      assets.push({name: item.name, format: item.format, width: item.width, height: item.height, url: stored.url});
    }
    this._patch('previews', id, {
      status: 'completed',
      progress: 1,
      assets,
      outputUrl: assets[0].url,
      metrics: {prepareMs, renderMs, totalMs: this.now() - startedAt, outputBytes},
      error: null,
      completedAt: iso(this.now()),
    });
    this.logger.info('marketing formats completed', {id, count: assets.length, renderMs});
  }

  async _verifyDuration(file, expectedSeconds) {
    if (!this.ffmpeg) return null;
    try {
      const actual = await this.ffmpeg.duration(file);
      if (actual === null) return null;
      if (Math.abs(actual - expectedSeconds) > 0.25) {
        throw new TransientError(`Output duration ${actual.toFixed(2)}s does not match ${expectedSeconds}s`, 'DURATION_MISMATCH');
      }
      return Math.round(actual * 100) / 100;
    } catch (err) {
      if (err.code === 'DURATION_MISMATCH') throw err;
      // ffprobe is only a QA check, so a missing ffprobe should not fail the render.
      this.logger.warn('duration check skipped', {error: err.message});
      return null;
    }
  }

  async _handleFailure({collection, id, err, attempt, stage}) {
    const isPreview = collection === 'previews';
    const maxAttempts = this.config.render.maxAttempts;
    const retry = isRetryable(err) && attempt < maxAttempts;
    const error = {
      code: err.code || 'RENDER_FAILED',
      message: String(err.message || err).slice(0, 500),
      stage,
      attempt,
      at: iso(this.now()),
    };

    if (retry) {
      const delayMs = this.config.render.retryBaseMs * 2 ** (attempt - 1);
      const nextAttemptAt = iso(this.now() + delayMs);
      this._patch(collection, id, {status: 'queued', lastError: error, nextAttemptAt, progress: 0, enqueuedAt: iso(this.now())});
      // The job is still running at this point, so ask for a re-run after it ends.
      this.queue?.enqueue(id, {delayMs, rerunIfActive: true});
      this.logger.warn('render failed, will retry', {id, stage, attempt, delayMs, code: error.code});
      return;
    }

    const failed = this._patch(collection, id, {status: 'failed', error, failedAt: iso(this.now()), nextAttemptAt: null});
    this.logger.error('render failed permanently', {id, stage, attempt, code: error.code, message: error.message});
    if (!isPreview) this._notify(failed, 'video.failed');
  }

  _patch(collection, id, patch) {
    return this.store.update(collection, id, {...patch, updatedAt: iso(this.now())});
  }

  // Webhooks are fire-and-forget so a slow receiver never holds a render slot.
  _notify(job, type) {
    if (!job.callbackUrl) return;
    const merchant = this.store.get('merchants', job.merchantId);
    const task = this._deliver(job, type, merchant?.webhookSecret || '');
    this._webhookTasks.add(task);
    task.finally(() => this._webhookTasks.delete(task));
  }

  async _deliver(job, type, secret) {
    const data = {
      id: job.id,
      contentId: job.contentId,
      merchantId: job.merchantId,
      templateId: job.templateId,
      productId: job.productId,
      status: job.status,
      outputUrl: job.outputUrl || null,
      error: job.error || null,
      metrics: job.metrics || null,
      completedAt: job.completedAt || null,
      failedAt: job.failedAt || null,
    };
    const result = await this.webhooks.deliver({url: job.callbackUrl, secret, type, data});
    const current = this.store.get('jobs', job.id);
    if (current) {
      const deliveries = [...(current.webhookDeliveries || []), {type, at: iso(this.now()), ...result}];
      this.store.update('jobs', job.id, {webhookDeliveries: deliveries});
    }
  }

  // Waits for in-flight webhook deliveries (used on shutdown and in tests).
  async drainWebhooks() {
    await Promise.allSettled([...this._webhookTasks]);
  }
}

function withTimeout(promise, ms, message) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new TransientError(message, 'RENDER_TIMEOUT')), ms);
    timer.unref?.();
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function iso(ms) {
  return new Date(ms).toISOString();
}

module.exports = {RenderWorker, TERMINAL};
