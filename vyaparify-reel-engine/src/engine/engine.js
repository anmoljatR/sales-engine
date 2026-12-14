'use strict';

const path = require('node:path');
const {AppError} = require('../errors');
const {CreateVideoSchema, CreatePreviewSchema, UpsertProductSchema, ConversionSchema, CreateMerchantSchema} = require('../validation');
const {assertMerchantAccess} = require('../auth');
const {isPrivateHost} = require('../render/assets');
const ids = require('./ids');
const {buildInputProps, buildRedirectUrl, fingerprintRequest} = require('./productMapper');
const {summarise} = require('./metrics');

const {LIBRARY, ARCHIVED, eligibility} = require('../templates/library');
const ACTIVE_STATUSES = new Set(['queued', 'preparing', 'rendering', 'uploading']);
const RENDER_ASSET_FILE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9]+$/;

// Business logic for merchants: creating videos and previews, product catalogue,
// approvals, shoppable manifests, attribution and metrics. HTTP concerns live in app.js;
// rendering lives in worker.js.
class VideoEngine {
  constructor({config, store, templates, queue, logger, now = () => new Date()}) {
    this.config = config;
    this.store = store;
    this.templates = templates;
    this.queue = queue;
    this.logger = logger;
    this.now = now;
  }

  iso() {
    return this.now().toISOString();
  }

  // ---------- merchants ----------

  createMerchant(body) {
    const {id, name} = CreateMerchantSchema.parse(body);
    if (this.store.has('merchants', id)) throw new AppError(409, 'MERCHANT_EXISTS', `Merchant ${id} already exists.`);
    const apiKey = `vpy_live_${ids.newRenderToken()}`;
    const webhookSecret = `whsec_${ids.newRenderToken()}`;
    const merchant = {id, name, status: 'active', webhookSecret, createdAt: this.iso()};
    this.store.put('merchants', id, merchant);
    this.store.put('apiKeys', ids.sha256(apiKey), {merchantId: id, createdAt: this.iso()});
    return {merchant: {id, name, status: 'active'}, apiKey, webhookSecret};
  }

  // ---------- product catalogue ----------

  upsertProduct(auth, productId, body) {
    const parsed = UpsertProductSchema.parse(body);
    const product = this._storeProduct(auth.merchantId, {...parsed, productId});
    return publicProduct(product);
  }

  getProduct(auth, productId) {
    const product = this.store.get('products', productKey(auth.merchantId, productId));
    if (!product) throw new AppError(404, 'PRODUCT_NOT_FOUND', `Product ${productId} not found.`);
    return publicProduct(product);
  }

  listProductVideos(auth, productId) {
    return this.store
      .list('jobs', (j) => j.merchantId === auth.merchantId && j.productId === productId && j.kind === 'video')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((j) => this.presentVideo(j));
  }

  _storeProduct(merchantId, product) {
    const record = {...product, merchantId, updatedAt: this.iso()};
    this.store.put('products', productKey(merchantId, product.productId), record);
    return record;
  }

  _resolveProduct(merchantId, input) {
    if (input.product) {
      if (input.product.productId !== input.productId) {
        throw new AppError(422, 'PRODUCT_ID_MISMATCH', 'product.productId must match productId.');
      }
      return this._storeProduct(merchantId, input.product);
    }
    const product = this.store.get('products', productKey(merchantId, input.productId));
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', `Product ${input.productId} is not in the catalogue. Send it inline or PUT /v1/products/${input.productId} first.`);
    }
    return product;
  }

  // ---------- validation shared by videos and previews ----------

  _prepareRequest(auth, body, {isPreview}) {
    const input = (isPreview ? CreatePreviewSchema : CreateVideoSchema).parse(body);
    assertMerchantAccess(auth, input.merchantId);

    const template = this.templates.get(input.templateId);
    if (!template) throw new AppError(404, 'TEMPLATE_NOT_FOUND', `Template ${input.templateId} does not exist.`);
    if (!template.durations.includes(input.durationSeconds)) {
      throw new AppError(422, 'DURATION_NOT_SUPPORTED', `${template.id} supports ${template.durations.join(', ')} seconds.`, {
        allowed: template.durations,
      });
    }
    if (!template.objectives.includes(input.objective)) {
      throw new AppError(422, 'OBJECTIVE_NOT_SUPPORTED', `${template.id} does not support objective "${input.objective}".`, {
        allowed: template.objectives,
      });
    }

    let product = this._resolveProduct(input.merchantId, input);
    if (template.id !== 'cinematic-reveal' && [...LIBRARY, ...ARCHIVED].some(t => t.id === template.id)) {
      if (template.id !== 'cinematic-reveal' && (input.music || input.voiceOver)) throw new AppError(422,'AUDIO_NOT_SUPPORTED','Phase 3A previews are silent.');
      const available = eligibility(template.id, product);
      if (!available.eligible) throw new AppError(422, 'TEMPLATE_INELIGIBLE', available.reasons.join(' '));
    }
    if (product.images.length < template.mediaRequirements.minImages) {
      throw new AppError(422, 'INSUFFICIENT_MEDIA', `${template.id} needs at least ${template.mediaRequirements.minImages} product photos.`);
    }
    product = {...product, images: product.images.slice(0, template.mediaRequirements.maxImages)};
    return {input, template, product};
  }

  _assertPreviewApproved(input, product) {
    const preview = this.store.get('previews', input.previewId);
    if (!preview || preview.merchantId !== input.merchantId) {
      throw new AppError(404, 'PREVIEW_NOT_FOUND', `Preview ${input.previewId} not found.`);
    }
    // Approving static artwork must never authorise a video nobody has watched.
    if (preview.format === 'marketing') {
      throw new AppError(409, 'PREVIEW_MISMATCH', 'These are static formats. Approve a video preview first.');
    }
    if (preview.status !== 'approved') {
      throw new AppError(409, 'PREVIEW_NOT_APPROVED', 'Approve the preview before rendering the full video.');
    }
    if (preview.fingerprint !== fingerprintRequest({...input, product}, {includeExtended:preview.fingerprintVersion === 2})) {
      throw new AppError(409, 'PREVIEW_MISMATCH', 'The request differs from the approved preview. Create a new preview.');
    }
  }

  _assertCallbackAllowed(url) {
    const u = new URL(url);
    if (u.protocol === 'http:' && !this.config.security.allowHttpCallbacks) {
      throw new AppError(422, 'CALLBACK_URL_INSECURE', 'callbackUrl must use https.');
    }
    if (!this.config.security.allowPrivateAssetUrls && isPrivateHost(u.hostname)) {
      throw new AppError(422, 'CALLBACK_URL_BLOCKED', 'callbackUrl host is not allowed.');
    }
  }

  // ---------- videos ----------

  createVideo(auth, body, {idempotencyKey = null} = {}) {
    if (idempotencyKey) {
      const existing = this.store.get('idempotency', `${auth.merchantId}:${idempotencyKey}`);
      if (existing) {
        return {job: this.presentVideo(this.store.get('jobs', existing.jobId)), replayed: true};
      }
    }

    const {input, template, product} = this._prepareRequest(auth, body, {isPreview: false});
    if (input.previewId) {
      this._assertPreviewApproved(input, product);
    } else if (this.config.security.requireApprovedPreview) {
      throw new AppError(422, 'PREVIEW_REQUIRED', 'An approved preview is required before rendering.');
    }
    if (input.callbackUrl) this._assertCallbackAllowed(input.callbackUrl);

    const id = ids.newJobId();
    const contentId = ids.newContentId();
    const now = this.iso();
    const job = {
      id,
      kind: 'video',
      merchantId: input.merchantId,
      status: 'queued',
      contentId,
      templateId: template.id,
      productId: input.productId,
      durationSeconds: input.durationSeconds,
      objective: input.objective,
      language: input.language,
      previewId: input.previewId || null,
      callbackUrl: input.callbackUrl || null,
      inputProps: buildInputProps({request: input, product, contentId}),
      renderToken: ids.newRenderToken(),
      attempts: 0,
      progress: 0,
      outputUrl: null,
      storageKey: null,
      metrics: null,
      error: null,
      lastError: null,
      nextAttemptAt: null,
      webhookDeliveries: [],
      createdAt: now,
      updatedAt: now,
      enqueuedAt: now,
      completedAt: null,
      failedAt: null,
    };

    this.store.put('jobs', id, job);
    this.store.put('contentIds', contentId, {jobId: id});
    if (idempotencyKey) this.store.put('idempotency', `${auth.merchantId}:${idempotencyKey}`, {jobId: id, createdAt: now});
    this.queue.enqueue(id);
    this.logger.info('video queued', {id, contentId, merchantId: auth.merchantId, templateId: template.id, durationSeconds: input.durationSeconds});
    return {job: this.presentVideo(job), replayed: false};
  }

  getVideo(auth, id) {
    return this.presentVideo(this._owned('jobs', id, auth, 'kind', 'video'));
  }

  listVideos(auth, {status, productId, limit = 50} = {}) {
    return this.store
      .list('jobs', (j) => j.merchantId === auth.merchantId && j.kind === 'video')
      .filter((j) => (!status || j.status === status) && (!productId || j.productId === productId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, Math.min(Number(limit) || 50, 200))
      .map((j) => this.presentVideo(j));
  }

  cancelVideo(auth, id) {
    const job = this._owned('jobs', id, auth, 'kind', 'video');
    if (job.status !== 'queued') {
      throw new AppError(409, 'NOT_CANCELLABLE', `Only queued videos can be cancelled (current status: ${job.status}).`);
    }
    const updated = this.store.update('jobs', id, {status: 'cancelled', updatedAt: this.iso()});
    this.logger.info('video cancelled', {id});
    return this.presentVideo(updated);
  }

  // ---------- previews ----------

  createPreview(auth, body) {
    const {input, template, product} = this._prepareRequest(auth, body, {isPreview: true});
    const id = ids.newPreviewId();
    const now = this.iso();
    const preview = {
      id,
      kind: 'preview',
      format: input.format,
      copy: input.copy || {},
      merchantId: input.merchantId,
      status: 'queued',
      templateId: template.id,
      productId: input.productId,
      durationSeconds: input.durationSeconds,
      previewAt: template.previewAt,
      fingerprint: fingerprintRequest({...input, product}),
      fingerprintVersion: 2,
      inputProps: buildInputProps({request: input, product, contentId: 'preview'}),
      renderToken: ids.newRenderToken(),
      attempts: 0,
      outputUrl: null,
      metrics: null,
      error: null,
      createdAt: now,
      updatedAt: now,
      enqueuedAt: now,
      approvedAt: null,
    };
    this.store.put('previews', id, preview);
    this.queue.enqueue(id);
    return this.presentPreview(preview);
  }

  getPreview(auth, id) {
    return this.presentPreview(this._owned('previews', id, auth));
  }

  approvePreview(auth, id) {
    const preview = this._owned('previews', id, auth);
    if (preview.status !== 'completed') {
      throw new AppError(409, 'PREVIEW_NOT_READY', `Preview is ${preview.status}; wait until it is completed.`);
    }
    const now = this.iso();
    const updated = this.store.update('previews', id, {status: 'approved', approvedAt: now, approvedBy: auth.merchantId, updatedAt: now});
    this.logger.info('preview approved', {id, merchantId: auth.merchantId});
    return this.presentPreview(updated);
  }

  // ---------- attribution & public read paths ----------

  // Records the click and returns the attributed checkout URL. Called by the
  // /r/:contentId/:productId route that shoppable cards link to.
  resolveCheckout(contentId, productId, variantId) {
    const ref = this.store.get('contentIds', contentId);
    const job = ref ? this.store.get('jobs', ref.jobId) : null;
    if (!job || job.status === 'cancelled' || job.status === 'failed') {
      throw new AppError(404, 'CONTENT_NOT_FOUND', 'This video link is not available.');
    }
    const primary = job.inputProps.product;
    const product = primary.productId === productId ? primary : job.templateId === 'colour-collection' ? (primary.relatedProducts || []).find(p=>p.productId===productId) : null;
    if (!product) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product is not part of this video.');

    const variant = variantId ? (product.variants || []).find((v) => v.id === variantId) : null;
    if (variantId && !variant) throw new AppError(404, 'VARIANT_NOT_FOUND', 'Variant not found.');
    if (variant && !variant.available) throw new AppError(409, 'VARIANT_UNAVAILABLE', 'This variant is sold out.');

    this.store.put('attributionEvents', ids.newEventId(), {
      type: 'click',
      contentId,
      merchantId: job.merchantId,
      productId,
      variantId: variant ? variant.id : null,
      at: this.iso(),
    });

    const url = new URL(product.checkoutUrl);
    // Campaign aliases carry their own UTM set and per-asset contentId.
    if (ref.utm) {
      for (const [k, v] of Object.entries(ref.utm)) url.searchParams.set(k, v);
      url.searchParams.set('vpc', contentId);
    }
    if (variant) url.searchParams.set('vpv', variant.id);
    return url.toString();
  }

  // Public manifest for the shoppable player. Only completed videos are exposed.
  getManifest(contentId) {
    const ref = this.store.get('contentIds', contentId);
    const job = ref ? this.store.get('jobs', ref.jobId) : null;
    if (!job || job.kind !== 'video' || job.status !== 'completed') {
      throw new AppError(404, 'VIDEO_NOT_READY', 'Video not found or not finished rendering.');
    }
    const template = this.templates.get(job.templateId);
    const product = job.inputProps.product;
    const remoteOnly = (u) => (u && /^https?:\/\//i.test(u) ? u : null);
    const related = job.templateId === 'colour-collection' ? (job.inputProps.collection || []).slice(0,1) : [];
    const cues = related.length ? [{productIndex:0,startSec:0,endSec:job.durationSeconds*.5},{productIndex:1,startSec:job.durationSeconds*.5,endSec:job.durationSeconds*.75},{productIndex:0,startSec:job.durationSeconds*.75,endSec:job.durationSeconds}] : template.buildCues(job.durationSeconds,1);

    return {
      contentId,
      videoUrl: job.outputUrl,
      durationSeconds: job.durationSeconds,
      aspectRatio: '9:16',
      brand: {businessName: job.inputProps.brand.businessName, logoUrl: remoteOnly(job.inputProps.brand.logoUrl)},
      cards: [
        {
          productId: product.productId,
          name: product.name,
          description: product.description,
          priceLabel: product.priceLabel,
          compareAtLabel: product.compareAtLabel,
          image: remoteOnly(job.inputProps.media.images[0] && job.inputProps.media.images[0].url),
          variants: product.variants.map((v) => ({id: v.id, label: v.label, available: v.available})),
          buyUrl: buildRedirectUrl(this.config.publicBaseUrl, {contentId, productId: product.productId}),
        },
        ...related.map(p=>({productId:p.productId,name:p.name,description:'',priceLabel:p.priceLabel,compareAtLabel:null,image:remoteOnly(p.imageUrl),variants:[],buyUrl:buildRedirectUrl(this.config.publicBaseUrl,{contentId,productId:p.productId})})),
      ],
      cues: cues.map((c) => ({cardIndex: c.productIndex, startSec: c.startSec, endSec: c.endSec})),
    };
  }

  recordConversion(auth, body) {
    const {contentId, orderId, amount, currency} = ConversionSchema.parse(body);
    const ref = this.store.get('contentIds', contentId);
    const job = ref ? this.store.get('jobs', ref.jobId) : null;
    if (!job || job.merchantId !== auth.merchantId) throw new AppError(404, 'CONTENT_NOT_FOUND', 'contentId not found.');

    const key = `${auth.merchantId}:${orderId}`;
    if (this.store.has('conversions', key)) {
      return {...this.store.get('conversions', key), duplicate: true};
    }
    const record = {contentId, orderId, amount, currency, merchantId: auth.merchantId, at: this.iso()};
    this.store.put('conversions', key, record);
    return {...record, duplicate: false};
  }

  attribution(auth, id) {
    const job = this._owned('jobs', id, auth, 'kind', 'video');
    const clicks = this.store.list('attributionEvents', (e) => e.contentId === job.contentId && e.type === 'click').length;
    const conversions = this.store.list('conversions', (c) => c.contentId === job.contentId);
    const revenue = conversions.reduce((sum, c) => sum + c.amount, 0);
    return {
      contentId: job.contentId,
      clicks,
      conversions: conversions.length,
      revenue: Math.round(revenue * 100) / 100,
      currency: conversions[0]?.currency || job.inputProps.product.currency,
      conversionRate: clicks ? Math.round((conversions.length / clicks) * 10000) / 10000 : null,
    };
  }

  metrics(auth) {
    const jobs = this.store.list('jobs', (j) => j.merchantId === auth.merchantId && j.kind === 'video');
    return summarise(jobs);
  }

  listTemplates() {
    // Only the curated library is listed. Archived ids still resolve by id for existing work.
    return LIBRARY.map((t) => publicTemplate(this.templates.get(t.id)));
  }

  getTemplate(id) {
    const t = this.templates.get(id);
    if (!t) throw new AppError(404, 'TEMPLATE_NOT_FOUND', `Template ${id} does not exist.`);
    return publicTemplate(t);
  }

  // Serves prepared render assets to Remotion. Access requires the per-job
  // random token, so the route cannot be enumerated.
  getRenderAssetPath(jobId, token, file) {
    if (!RENDER_ASSET_FILE.test(file)) return null;
    const record = this.store.get('jobs', jobId) || this.store.get('previews', jobId);
    if (!record || !record.renderToken || !ids.safeEqual(record.renderToken, token)) return null;
    return path.join(this.config.workDir, jobId, 'assets', file);
  }

  // ---------- startup recovery ----------

  // Jobs interrupted by a restart go back to the queue.
  recoverPending() {
    let count = 0;
    for (const collection of ['jobs', 'previews']) {
      for (const record of this.store.list(collection, (r) => ACTIVE_STATUSES.has(r.status))) {
        this.store.update(collection, record.id, {status: 'queued', enqueuedAt: this.iso(), updatedAt: this.iso()});
        this.queue.enqueue(record.id);
        count += 1;
      }
    }
    if (count) this.logger.warn('recovered interrupted jobs', {count});
    return count;
  }

  // ---------- presenters ----------

  presentVideo(job) {
    if (!job) return null;
    const {webhookDeliveries, renderToken, inputProps, ...rest} = job; // eslint-disable-line no-unused-vars
    return {
      ...rest,
      playerUrl: `${this.config.publicBaseUrl}/player/${job.contentId}`,
      webhookDeliveries: webhookDeliveries.map(({type, at, delivered, attempts, status}) => ({type, at, delivered, attempts, status})),
    };
  }

  presentPreview(p) {
    return {
      id: p.id,
      status: p.status,
      templateId: p.templateId,
      productId: p.productId,
      durationSeconds: p.durationSeconds,
      imageUrl: p.format === 'video' ? p.posterUrl : p.outputUrl,
      videoUrl: p.format === 'video' ? p.outputUrl : null,
      format: p.format || 'still',
      assets: p.assets || [],
      metrics: p.metrics,
      copy: p.copy || {},
      fingerprint: p.fingerprint,
      attempts: p.attempts,
      error: p.error || null,
      approvedAt: p.approvedAt,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  }

  _owned(collection, id, auth, kindField, kindValue) {
    const rec = this.store.get(collection, id);
    if (!rec || rec.merchantId !== auth.merchantId || (kindField && rec[kindField] !== kindValue)) {
      throw new AppError(404, 'NOT_FOUND', `${collection === 'jobs' ? 'Video' : 'Preview'} ${id} not found.`);
    }
    return rec;
  }
}

function productKey(merchantId, productId) {
  return `${merchantId}:${productId}`;
}

function publicProduct(p) {
  const {merchantId, ...rest} = p; // eslint-disable-line no-unused-vars
  return rest;
}

function publicTemplate(t) {
  return {
    id: t.id,
    name: t.name,
    description: t.description,
    durations: t.durations,
    objectives: t.objectives,
    mediaRequirements: t.mediaRequirements,
  };
}

module.exports = {VideoEngine, ACTIVE_STATUSES};
