'use strict';

const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const {ZodError} = require('zod');
const {AppError} = require('./errors');
const {createAuthMiddleware} = require('./auth');

// HTTP surface. Each route validates nothing itself; the engine does that and
// throws AppError / ZodError, which the error handler maps to JSON responses.
function createApp({engine, store, config, logger, campaigns}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use(express.json({limit: '256kb'}));

  app.get('/healthz', (req, res) => {
    res.json({ok: true, uptimeSec: Math.round(process.uptime())});
  });

  // ----- public, unauthenticated -----

  app.get('/player/:contentId', (req, res, next) => {
    const file = path.join(config.playerDir, 'index.html');
    if (!fs.existsSync(file)) return next(new AppError(404, 'NOT_FOUND', 'Player is not installed.'));
    res.sendFile(file);
  });
  app.use('/player-assets', express.static(config.playerDir, {index: false}));

  // Campaign review page (static; it calls the authenticated API with a key the admin enters).
  app.get('/campaign/:id', (req, res) => res.sendFile(path.join(config.root, 'src', 'campaign', 'review', 'index.html')));
  app.use('/campaign-assets', express.static(path.join(config.root, 'src', 'campaign', 'review'), {index: false}));
  // F09 is a static design review only; it cannot enter the video queue yet.
  app.use('/campaign-designs/minimalist', express.static(path.join(config.root, 'pilot', 'design', 'minimalist'), {index: 'review.html', dotfiles: 'deny'}));

  app.get('/v1/public/videos/:contentId/manifest', (req, res) => {
    res.set('Cache-Control', 'public, max-age=60');
    res.json(engine.getManifest(req.params.contentId));
  });

  // Attribution redirect used by shoppable cards. Records the click, then sends
  // the shopper to the merchant checkout with vpc/vpv/utm parameters attached.
  app.get('/r/:contentId/:productId', (req, res) => {
    const variant = typeof req.query.variant === 'string' ? req.query.variant : null;
    const target = engine.resolveCheckout(req.params.contentId, req.params.productId, variant);
    res.set('Cache-Control', 'no-store');
    res.redirect(302, target);
  });

  // Prepared render assets, read by the Remotion renderer on this host.
  app.get('/_render/:jobId/:token/:file', (req, res) => {
    const filePath = engine.getRenderAssetPath(req.params.jobId, req.params.token, req.params.file);
    if (!filePath || !fs.existsSync(filePath)) return res.status(404).json({error: {code: 'NOT_FOUND'}});
    res.set('Access-Control-Allow-Origin', '*');
    res.sendFile(filePath);
  });

  if (config.storage.driver === 'local') {
    app.use('/files', express.static(config.outputDir, {maxAge: '1y', immutable: true}));
  }

  // ----- merchant API (Bearer key) -----

  const v1 = express.Router();
  v1.use(createAuthMiddleware(store));
  v1.use((req, res, next) => {
    const renders = req.method === 'POST' && (['/previews', '/videos', '/campaigns'].includes(req.path) || req.path.endsWith('/regenerate-media') || req.path.endsWith('/template-previews') || req.path.endsWith('/template-formats') || req.path.endsWith('/claude-copy') || req.path.endsWith('/claude-copy/apply'));
    if (config.snapshotPreview && renders) return res.status(503).json({error: {code: 'PREVIEW_RENDER_DISABLED', message: 'Media rendering is unavailable on this free campaign preview. Existing media, copy editing, approvals and export remain available.'}});
    next();
  });

  v1.get('/templates', (req, res) => res.json({data: engine.listTemplates()}));
  v1.get('/templates/:id', (req, res) => res.json(engine.getTemplate(req.params.id)));

  v1.post('/previews', (req, res) => {
    res.status(202).json(engine.createPreview(req.auth, req.body));
  });
  v1.get('/previews/:id', (req, res) => res.json(engine.getPreview(req.auth, req.params.id)));
  v1.post('/previews/:id/approve', (req, res) => res.json(engine.approvePreview(req.auth, req.params.id)));

  v1.post('/videos', (req, res) => {
    const idempotencyKey = req.get('idempotency-key') || null;
    const {job, replayed} = engine.createVideo(req.auth, req.body, {idempotencyKey});
    res.status(replayed ? 200 : 202).set('Location', `/v1/videos/${job.id}`).json({...job, replayed});
  });
  v1.get('/videos', (req, res) => {
    res.json({data: engine.listVideos(req.auth, {status: req.query.status, productId: req.query.productId, limit: req.query.limit})});
  });
  v1.get('/videos/:id', (req, res) => res.json(engine.getVideo(req.auth, req.params.id)));
  v1.post('/videos/:id/cancel', (req, res) => res.json(engine.cancelVideo(req.auth, req.params.id)));
  v1.get('/videos/:id/attribution', (req, res) => res.json(engine.attribution(req.auth, req.params.id)));

  v1.put('/products/:productId', (req, res) => {
    res.json(engine.upsertProduct(req.auth, req.params.productId, req.body));
  });
  v1.get('/products/:productId', (req, res) => res.json(engine.getProduct(req.auth, req.params.productId)));
  v1.get('/products/:productId/videos', (req, res) => {
    res.json({data: engine.listProductVideos(req.auth, req.params.productId)});
  });

  v1.post('/attribution/conversions', (req, res) => {
    const result = engine.recordConversion(req.auth, req.body);
    res.status(result.duplicate ? 200 : 201).json(result);
  });

  v1.get('/metrics', (req, res) => res.json(engine.metrics(req.auth)));

  // Campaign generator (Phase 3). Videos are reused; only stills render.
  const cm = campaigns;
  v1.post('/campaigns', (req, res) => res.status(202).json(cm.create(req.auth, req.body)));
  v1.get('/campaigns/:id/templates', (req,res)=>res.json(cm.templateOptions(req.auth,req.params.id)));
  v1.post('/campaigns/:id/template-previews', (req,res)=>res.status(202).json(cm.createTemplatePreview(req.auth,req.params.id,req.body)));
  v1.post('/campaigns/:id/template-formats', (req,res)=>res.status(202).json(cm.createTemplateFormats(req.auth,req.params.id,req.body)));
  v1.post('/campaigns/:id/claude-copy', (req,res,next)=>cm.claudeSuggest(req.auth,req.params.id).then(r=>res.json(r),next));
  v1.post('/campaigns/:id/claude-copy/apply', (req,res)=>res.json(cm.claudeApply(req.auth,req.params.id,req.body)));
  v1.get('/campaigns/:id', (req, res) => res.json(cm.present(cm._owned(req.auth, req.params.id).id)));
  v1.patch('/campaigns/:id/assets/:assetId', (req, res) => res.json(cm.editAsset(req.auth, req.params.id, req.params.assetId, req.body)));
  v1.post('/campaigns/:id/assets/:assetId/regenerate-copy', (req, res) => res.json(cm.regenerateCopy(req.auth, req.params.id, req.params.assetId)));
  v1.post('/campaigns/:id/assets/:assetId/regenerate-media', (req, res) => res.status(202).json(cm.regenerateMedia(req.auth, req.params.id, req.params.assetId)));
  v1.post('/campaigns/:id/assets/:assetId/decision', (req, res) => res.json(cm.setApproval(req.auth, req.params.id, req.params.assetId, (req.body || {}).decision)));
  v1.get('/campaigns/:id/calendar', (req, res) => res.json(cm.calendar(req.auth, req.params.id)));
  v1.get('/campaigns/:id/export', (req, res) => res.json(cm.exportPackage(req.auth, req.params.id)));

  app.use('/v1', v1);

  // ----- errors -----

  app.use((req, res) => {
    res.status(404).json({error: {code: 'NOT_FOUND', message: `No route for ${req.method} ${req.path}`}});
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof ZodError) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed.',
          details: err.issues.map((i) => ({path: i.path.join('.'), message: i.message})),
        },
      });
    }
    if (err instanceof AppError) {
      return res.status(err.status).json({error: {code: err.code, message: err.message, ...(err.details ? {details: err.details} : {})}});
    }
    if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
      return res.status(err.status || 400).json({error: {code: 'INVALID_JSON', message: err.message}});
    }
    logger.error('unhandled request error', {method: req.method, path: req.path, error: err.message, stack: err.stack});
    return res.status(500).json({error: {code: 'INTERNAL', message: 'Unexpected server error.'}});
  });

  return app;
}

module.exports = {createApp};
