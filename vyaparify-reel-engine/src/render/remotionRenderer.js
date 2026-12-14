'use strict';

const {TransientError} = require('../errors');

// Wraps Remotion's Node APIs. Remotion packages are required lazily so the API
// can start (and tests can run) without loading Chromium.
//
// Interface used by the render pool and the child process:
//   render({templateId, inputProps, outputPath, onProgress, serveUrl?}) -> {frames, fps}
//   still({templateId, inputProps, outputPath, frame, serveUrl?})        -> {outputPath}

// Bundles the Remotion project once per process. The bundle is pure webpack
// work and does not launch a browser, so it is safe to do in the API process.
function createBundleCache({entryPoint, logger = null, loadBundler = () => require('@remotion/bundler')}) {
  let serveUrlPromise = null;
  return {
    getServeUrl() {
      if (!serveUrlPromise) {
        logger?.info('remotion bundle starting', {entryPoint});
        serveUrlPromise = Promise.resolve()
          .then(() => loadBundler().bundle({entryPoint, webpackOverride: (config) => config}))
          .then((url) => {
            logger?.info('remotion bundle ready', {serveUrl: url});
            return url;
          })
          .catch((err) => {
            serveUrlPromise = null; // allow a retry on the next job
            throw new TransientError(`Remotion bundle failed: ${err.message}`, 'BUNDLE_FAILED');
          });
      }
      return serveUrlPromise;
    },
  };
}

// Renders in the current process. Used by the render child process (render-child.js),
// and directly in tests that do not need isolation.
function createRemotionRenderer({
  entryPoint,
  frameConcurrency = 2,
  timeoutMs = 600000,
  bundleCache = createBundleCache({entryPoint}),
  loadRemotion = () => ({renderer: require('@remotion/renderer')}),
} = {}) {
  async function selectComposition(serveUrl, templateId, inputProps) {
    const {renderer} = loadRemotion();
    return renderer.selectComposition({serveUrl, id: templateId, inputProps});
  }

  return {
    async render({templateId, inputProps, outputPath, onProgress, serveUrl: givenServeUrl}) {
      const {renderer} = loadRemotion();
      const serveUrl = givenServeUrl || (await bundleCache.getServeUrl());
      try {
        const composition = await selectComposition(serveUrl, templateId, inputProps);
        await renderer.renderMedia({
          composition,
          serveUrl,
          codec: 'h264',
          outputLocation: outputPath,
          inputProps,
          concurrency: frameConcurrency,
          crf: 18,
          pixelFormat: 'yuv420p',
          colorSpace: 'bt709',
          imageFormat: 'jpeg',
          jpegQuality: 90,
          audioCodec: 'aac',
          overwrite: true,
          timeoutInMilliseconds: timeoutMs,
          logLevel: 'error',
          onProgress: ({progress}) => onProgress?.(progress),
        });
        return {frames: composition.durationInFrames, fps: composition.fps};
      } catch (err) {
        throw new TransientError(`Remotion render failed: ${err.message}`, 'RENDER_FAILED');
      }
    },

    // Several stills of one batch, sharing one browser.
    async stills({items, serveUrl: givenServeUrl}) {
      const {renderer} = loadRemotion();
      const serveUrl = givenServeUrl || (await bundleCache.getServeUrl());
      let browser;
      try {
        browser = await renderer.openBrowser('chrome');
        for (const {templateId, inputProps, outputPath} of items) {
          const composition = await renderer.selectComposition({serveUrl, id: templateId, inputProps, puppeteerInstance: browser});
          await renderer.renderStill({composition, serveUrl, inputProps, output: outputPath, puppeteerInstance: browser, imageFormat: 'png', logLevel: 'error', overwrite: true});
        }
        return {count: items.length};
      } catch (err) {
        throw new TransientError(`Remotion still batch failed: ${err.message}`, 'RENDER_FAILED');
      } finally {
        await browser?.close({silent: true});
      }
    },

    async still({templateId, inputProps, outputPath, frame, serveUrl: givenServeUrl}) {
      const {renderer} = loadRemotion();
      const serveUrl = givenServeUrl || (await bundleCache.getServeUrl());
      try {
        const composition = await selectComposition(serveUrl, templateId, inputProps);
        await renderer.renderStill({
          composition,
          serveUrl,
          output: outputPath,
          frame: Math.min(frame, composition.durationInFrames - 1),
          inputProps,
          imageFormat: 'png',
          logLevel: 'error',
          overwrite: true,
        });
        return {outputPath};
      } catch (err) {
        throw new TransientError(`Remotion still render failed: ${err.message}`, 'RENDER_FAILED');
      }
    },
  };
}

module.exports = {createRemotionRenderer, createBundleCache};
