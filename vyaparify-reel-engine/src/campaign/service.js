'use strict';

const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const {AppError} = require('../errors');
const {assertMerchantAccess} = require('../auth');
const ids = require('../engine/ids');
const {buildRedirectUrl, formatMoney} = require('../engine/productMapper');
const {PLATFORMS, buildTrackedUrl} = require('./tracking');
const {buildCopy} = require('./copy');
const {LIBRARY, eligibility} = require('../templates/library');
const {buildSchedule, SLOTS} = require('./schedule');
const {writeCopy, checkFields, readApiKey} = require('../ai/claudeCopy');

// Asset plan for one product. Video assets reuse the approved MP4 (no new render).
// Still assets are rendered once each. Text assets are generated from facts only.
const ASSET_PLAN = [
  {platform: 'instagram-reel', kind: 'video', source: 'video'},
  {platform: 'instagram-carousel', kind: 'still', composition: 'campaign-carousel', slides: 4},
  {platform: 'instagram-story', kind: 'still', composition: 'campaign-story'},
  {platform: 'facebook-reel', kind: 'video', source: 'video'},
  {platform: 'facebook-product-post', kind: 'still', composition: 'campaign-facebook-post'},
  {platform: 'youtube-short', kind: 'video', source: 'video'},
  {platform: 'shoppable-video', kind: 'player'},
  {platform: 'seo-shopping-blog', kind: 'text'},
  {platform: 'pinterest-pin', kind: 'still', composition: 'campaign-pinterest-pin'},
  {platform: 'whatsapp-campaign', kind: 'text', reuseImageFrom: 'facebook-product-post'},
];

const PRIMARY_TEXT = {
  'instagram-reel': (c) => c.instagram.caption,
  'instagram-carousel': (c) => c.instagram.caption,
  'instagram-story': (c) => c.instagram.caption,
  'facebook-reel': (c) => c.facebook.caption,
  'facebook-product-post': (c) => c.facebook.caption,
  'youtube-short': (c) => c.youtube.description,
  'shoppable-video': (c) => c.instagram.caption,
  'seo-shopping-blog': (c) => c.blog.markdown,
  'pinterest-pin': (c) => c.pinterest.description,
  'whatsapp-campaign': (c) => c.whatsapp.message,
};

class CampaignService {
  constructor({container, now = () => new Date()}) {
    this.c = container;
    this.now = now;
    this.inflight = new Map();
  }

  templateOptions(auth, campaignId) {
    const campaign = this._owned(auth,campaignId);
    const product = this.c.store.get('products', campaign.merchantId + ':' + campaign.productId);
    const schedule = Object.fromEntries(buildSchedule(SLOTS.map(x => ({platform:x.platform, id:x.platform})), {startDate:this.now()}).plan.map(x => [x.platform, {day:x.day, date:x.date, time:x.time}]));
    const claude = {available: Boolean(this.c.claudeClient || readApiKey()), suggestion: campaign.claudeSuggestion || null};
    return {campaignId, claude, schedule, defaultCopy:{headline:product.name.slice(0,60),cta:'Shop now'}, destinations:[{productId:product.productId,name:product.name,url:product.checkoutUrl},...(product.relatedProducts||[]).map(p=>({productId:p.productId,name:p.name,url:p.checkoutUrl}))], templates: LIBRARY.map(t => {
      const all = this.c.store.list('previews', p => p.merchantId === auth.merchantId && p.campaignId === campaignId && p.templateId === t.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
      const latest = all.find(p => p.format !== 'marketing');
      const marketing = all.find(p => p.format === 'marketing');
      return {...t,...(t.campaignCopy ? this._templateCopy(campaign, product, t, latest) : {}),...eligibility(t.id,product),durations:this.c.templates.get(t.id).durations,preview:latest ? this.c.engine.presentPreview(latest) : null,marketing:marketing ? this.c.engine.presentPreview(marketing) : null};
    })};
  }

  // Captions, tracked product links, a blog article and shoppable cue times for one
  // template, from catalogue facts only. An unverified compare-at price is left out.
  _templateCopy(campaign, product, template, preview) {
    const source = this.c.store.get('jobs', campaign.videoJobId);
    const brand = source.inputProps.brand;
    const facts = product.facts || {};
    const video = preview && preview.status !== 'failed' ? this.c.engine.presentPreview(preview).videoUrl : null;
    const priceLabel = (product.priceIsFrom ? 'From ' : '') + formatMoney(product.price, product.currency);
    const links = {};
    const captions = Object.fromEntries(Object.keys(PRIMARY_TEXT).concat('instagram-post').map((platform) => {
      const link = buildTrackedUrl(product.checkoutUrl, {platform, campaignId: campaign.id, assetContentId: `${campaign.id}-${template.code}`});
      const copy = buildCopy({
        product: {...product, priceLabel, compareAtLabel: null}, facts, brand,
        headline: facts.shortName || product.name, destinationUrl: link, playerUrl: null,
      });
      links[platform] = link;
      let text = (PRIMARY_TEXT[platform] || PRIMARY_TEXT['instagram-carousel'])(copy);
      if (platform === 'seo-shopping-blog' && video) text = text.replace('\n\n', `\n\n<video src="${video}" controls playsinline></video>\n\n`);
      if (platform.startsWith('instagram')) text += `\n\n${copy.instagram.hashtags}`;
      return [platform, text];
    }));
    const cues = preview ? this.c.templates.get(template.id).buildCues(preview.durationSeconds) : [];
    return {captions, links, cues, productCard: {name: facts.shortName || product.name, price: priceLabel}};
  }

  // Asks the Claude API for template text. The result is only stored for review.
  async claudeSuggest(auth, campaignId) {
    const campaign = this._owned(auth, campaignId);
    const product = this.c.store.get('products', campaign.merchantId + ':' + campaign.productId);
    const result = await writeCopy({product, imageUrl: product.images[0]?.url, client: this.c.claudeClient});
    const suggestion = {...result, createdAt: this.now().toISOString(), appliedAt: null};
    this.c.store.update('campaigns', campaignId, {claudeSuggestion: suggestion});
    return suggestion;
  }

  // A person has read (and possibly edited) the text: save it to the product.
  claudeApply(auth, campaignId, body = {}) {
    const campaign = this._owned(auth, campaignId);
    if (!campaign.claudeSuggestion) throw new AppError(409, 'CLAUDE_NOTHING_TO_APPLY', 'Write the text first.');
    const {fields, rejected} = checkFields(body.fields || campaign.claudeSuggestion.fields);
    if (rejected.length) throw new AppError(422, 'CLAUDE_TEXT_REJECTED', rejected.map((r) => `${r.name} ${r.reason}`).join('; '));
    const key = campaign.merchantId + ':' + campaign.productId;
    const product = this.c.store.get('products', key);
    this.c.store.update('products', key, {facts: {...product.facts, ...fields}});
    const appliedAt = this.now().toISOString();
    this.c.store.update('campaigns', campaignId, {claudeCopy: {...campaign.claudeCopy, ...fields}, claudeSuggestion: {...campaign.claudeSuggestion, fields, appliedAt}});
    return {appliedAt, fields: Object.keys(fields)};
  }

  createTemplateFormats(auth, campaignId, body={}) {
    return this.createTemplatePreview(auth, campaignId, body, 'marketing');
  }

  createTemplatePreview(auth, campaignId, body={}, format='video') {
    const campaign = this._owned(auth,campaignId);
    const selected = LIBRARY.find(t=>t.id===body.templateId);
    if(!selected) throw new AppError(422,'TEMPLATE_NOT_FOUND','Choose one of the campaign templates.');
    const video = this.c.store.get('jobs',campaign.videoJobId);
    const product = this.c.store.get('products',campaign.merchantId + ':' + campaign.productId);
    const available = eligibility(selected.id,product);
    if(!available.eligible) throw new AppError(422,'TEMPLATE_INELIGIBLE',available.reasons.join(' '));
    const preview = this.c.engine.createPreview(auth,{
      merchantId:campaign.merchantId,businessName:video.inputProps.brand.businessName,
      brand:{logoUrl:video.inputProps.brand.logoUrl||undefined,colors:video.inputProps.brand.colors},
      productId:campaign.productId,templateId:selected.id,durationSeconds:body.durationSeconds||(this.c.templates.get(selected.id).durations.includes(15)?15:this.c.templates.get(selected.id).durations.at(-1)),
      objective:'conversion',language:'en',format,copy:body.copy||{headline:product.name.slice(0,60),cta:'Shop now'}
    });
    this.c.store.update('previews',preview.id,{campaignId});
    return preview;
  }

  // ---------- create ----------

  create(auth, body) {
    const {merchantId, productId, videoId, objective = 'conversion'} = body || {};
    if (!merchantId || !productId) throw new AppError(400, 'VALIDATION_ERROR', 'merchantId and productId are required.');
    assertMerchantAccess(auth, merchantId);

    const product = this.c.store.get('products', `${merchantId}:${productId}`);
    if (!product) throw new AppError(404, 'PRODUCT_NOT_FOUND', `Product ${productId} is not in the catalogue.`);

    const video = this._approvedVideo(merchantId, productId, videoId);
    const input = video.inputProps;
    const headline = (input.copy && input.copy.headline) || product.name;
    const campaignId = `cmp_${ids.newRenderToken().slice(0, 16)}`;
    const now = this.now().toISOString();

    const assets = ASSET_PLAN.map((plan, i) => this._buildAsset({plan, index: i, campaignId, merchantId, product, video, headline, objective}));

    const campaign = {
      id: campaignId,
      merchantId,
      productId,
      videoJobId: video.id,
      videoContentId: video.contentId,
      objective,
      status: 'generating',
      createdAt: now,
      updatedAt: now,
      assets,
      costUsd: 0,
      generationMs: null,
    };
    this.c.store.put('campaigns', campaignId, campaign);
    this._runGeneration(campaignId);
    return this.present(campaignId);
  }

  _approvedVideo(merchantId, productId, videoId) {
    const candidates = this.c.store
      .list('jobs', (j) => j.merchantId === merchantId && j.kind === 'video' && j.status === 'completed' && j.productId === productId)
      .filter((j) => !videoId || j.id === videoId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const video = candidates[0];
    if (!video) throw new AppError(422, 'NO_APPROVED_VIDEO', 'Render and approve a video for this product first.');
    return video;
  }

  _buildAsset({plan, index, campaignId, merchantId, product, video, headline, objective}) {
    const assetId = `ast_${ids.newRenderToken().slice(0, 14)}`;
    const meta = PLATFORMS[plan.platform];
    const contentId = ids.newContentId();
    const productUrl = product.checkoutUrl;

    let trackingUrl;
    if (plan.kind === 'video') {
      // Each platform gets its own contentId that points at the same MP4. Clicks are
      // attributed per platform through /r/<contentId>/<productId>.
      const utm = {utm_source: meta.source, utm_medium: meta.medium, utm_campaign: campaignId, utm_content: plan.platform};
      this.c.store.put('contentIds', contentId, {jobId: video.id, utm, campaignId, platform: plan.platform});
      trackingUrl = buildRedirectUrl(this.c.config.publicBaseUrl, {contentId, productId: product.productId});
    } else if (plan.kind === 'player') {
      trackingUrl = buildTrackedUrl(this._playerUrl(video), {platform: plan.platform, campaignId, assetContentId: contentId});
    } else {
      trackingUrl = buildTrackedUrl(productUrl, {platform: plan.platform, campaignId, assetContentId: contentId});
    }

    const copy = this._copy({product, video, headline, variant: 0, trackingUrl});

    return {
      id: assetId,
      index: index + 1,
      platform: plan.platform,
      label: meta.label,
      format: meta.format,
      ratio: meta.ratio,
      kind: plan.kind,
      contentId,
      status: plan.kind === 'video' || plan.kind === 'player' || plan.kind === 'text' ? 'ready' : 'queued',
      approval: 'pending',
      productUrl,
      trackingUrl,
      mediaUrls: plan.kind === 'video' ? [video.outputUrl] : plan.kind === 'player' ? [this._playerUrl(video)] : [],
      copyVariant: 0,
      copy,
      primaryText: PRIMARY_TEXT[plan.platform](copy),
      primaryTextEdited: false,
      reuse: plan.kind === 'video' ? {of: 'video', jobId: video.id} : plan.reuseImageFrom ? {of: plan.reuseImageFrom} : null,
      renderMs: 0,
      costUsd: 0,
      generationMs: 0,
      error: null,
      composition: plan.composition || null,
      slides: plan.slides || null,
    };
  }

  // ---------- generation (background, one render at a time) ----------

  _runGeneration(campaignId) {
    if (this.inflight.has(campaignId)) return this.inflight.get(campaignId);
    const task = this._generate(campaignId)
      .catch((err) => this.c.logger.error('campaign generation crashed', {campaignId, error: err.message}))
      .finally(() => this.inflight.delete(campaignId));
    this.inflight.set(campaignId, task);
    return task;
  }

  async _generate(campaignId) {
    const started = Date.now();
    for (const asset of this.c.store.get('campaigns', campaignId).assets) {
      if (asset.status !== 'queued') continue;
      await this._renderStill(campaignId, asset.id);
    }
    // WhatsApp reuses the Facebook product post image rather than rendering again.
    const fb = this._find(campaignId, 'facebook-product-post');
    const wa = this._find(campaignId, 'whatsapp-campaign');
    if (fb && wa) this._patchAsset(campaignId, wa.id, {mediaUrls: fb.mediaUrls, status: fb.status === 'ready' ? 'ready' : 'failed'});
    const campaign = this.c.store.get('campaigns', campaignId);
    const generationMs = Date.now() - started;
    const costUsd = campaign.assets.reduce((s, a) => s + (a.costUsd || 0), 0);
    this.c.store.update('campaigns', campaignId, {
      status: campaign.assets.every((a) => a.status === 'ready') ? 'ready' : 'needs_attention',
      generationMs,
      costUsd: Math.round(costUsd * 1e6) / 1e6,
      updatedAt: this.now().toISOString(),
    });
  }

  async _renderStill(campaignId, assetId) {
    const campaign = this.c.store.get('campaigns', campaignId);
    const asset = campaign.assets.find((a) => a.id === assetId);
    const video = this.c.store.get('jobs', campaign.videoJobId);
    this._patchAsset(campaignId, assetId, {status: 'rendering'});
    const t0 = Date.now();
    try {
      const slides = asset.slides || 1;
      const urls = [];
      let renderMs = 0;
      const dir = path.join(this.c.config.workDir, 'campaigns', campaignId);
      await fsp.mkdir(dir, {recursive: true});
      for (let s = 0; s < slides; s += 1) {
        const inputProps = this._stillProps(campaign, asset, video, s);
        const file = path.join(dir, `${assetId}-${s}.png`);
        const r0 = Date.now();
        await this.c.renderer.still({templateId: asset.composition, inputProps, outputPath: file, frame: 0});
        renderMs += Date.now() - r0;
        const stored = await this.c.storage.put({key: `${campaign.merchantId}/campaigns/${campaignId}/${assetId}-${s + 1}.png`, filePath: file, contentType: 'image/png'});
        urls.push(stored.url);
      }
      const costUsd = (renderMs / 1000) * this.c.config.cost.computePerSecondUsd;
      this._patchAsset(campaignId, assetId, {
        status: 'ready',
        mediaUrls: urls,
        renderMs,
        costUsd: Math.round(costUsd * 1e6) / 1e6,
        generationMs: Date.now() - t0,
        error: null,
      });
    } catch (err) {
      this._patchAsset(campaignId, assetId, {status: 'failed', error: {code: err.code || 'RENDER_FAILED', message: String(err.message).slice(0, 300)}, generationMs: Date.now() - t0});
      this.c.logger.warn('campaign asset failed', {campaignId, assetId, error: err.message});
    } finally {
      await fsp.rm(path.join(this.c.config.workDir, 'campaigns', campaignId), {recursive: true, force: true}).catch(() => {});
    }
  }

  _stillProps(campaign, asset, video, slide) {
    const product = this.c.store.get('products', `${campaign.merchantId}:${campaign.productId}`);
    const facts = product.facts || {};
    const input = video.inputProps;
    const copy = asset.copy;
    const remoteImage = input.media.images[0] && input.media.images[0].url;
    return {
      slide,
      brand: {businessName: input.brand.businessName, logoUrl: input.brand.logoUrl, colors: input.brand.colors},
      product: {
        name: product.name,
        priceLabel: input.product.priceLabel,
        compareAtLabel: input.product.compareAtLabel,
        features: product.features || [],
        description: product.description || '',
        sizes: facts.sizes || '',
        xlPricing: facts.xlPricing || '',
        dispatch: facts.dispatch || '',
      },
      copy: {tag: copy.tag, headline: copy.headline, cta: copy.cta},
      image: remoteImage,
      destinationText: product.checkoutUrl.replace(/^https?:\/\//, '').split('?')[0],
    };
  }

  // ---------- editing and regeneration ----------

  editAsset(auth, campaignId, assetId, body) {
    const campaign = this._owned(auth, campaignId);
    const asset = this._asset(campaign, assetId);
    const text = body && typeof body.primaryText === 'string' ? body.primaryText : null;
    if (text === null) throw new AppError(400, 'VALIDATION_ERROR', 'primaryText (string) is required.');
    if (text.length > 4000) throw new AppError(400, 'VALIDATION_ERROR', 'primaryText is limited to 4000 characters.');
    this._patchAsset(campaignId, asset.id, {primaryText: text, primaryTextEdited: true, approval: asset.approval === 'approved' ? 'pending' : asset.approval});
    return this.present(campaignId);
  }

  regenerateCopy(auth, campaignId, assetId) {
    const campaign = this._owned(auth, campaignId);
    const asset = this._asset(campaign, assetId);
    const product = this.c.store.get('products', `${campaign.merchantId}:${campaign.productId}`);
    const video = this.c.store.get('jobs', campaign.videoJobId);
    const variant = asset.copyVariant + 1;
    const copy = this._copy({product, video, headline: video.inputProps.copy.headline || product.name, variant, trackingUrl: asset.trackingUrl});
    this._patchAsset(campaignId, asset.id, {copy, copyVariant: variant, primaryText: PRIMARY_TEXT[asset.platform](copy), primaryTextEdited: false});
    return {renderTriggered: false, ...this.present(campaignId)};
  }

  regenerateMedia(auth, campaignId, assetId) {
    const campaign = this._owned(auth, campaignId);
    const asset = this._asset(campaign, assetId);
    if (asset.kind !== 'still') {
      throw new AppError(409, 'REUSE_ONLY', `${asset.label} reuses the approved video or player. Regenerate the video from the engine instead.`);
    }
    this._patchAsset(campaignId, asset.id, {status: 'queued', approval: 'pending', error: null});
    this.c.store.update('campaigns', campaignId, {status: 'generating', updatedAt: this.now().toISOString()});
    this._runGeneration(campaignId);
    return this.present(campaignId);
  }

  setApproval(auth, campaignId, assetId, decision) {
    const campaign = this._owned(auth, campaignId);
    const asset = this._asset(campaign, assetId);
    if (!['approved', 'rejected', 'pending'].includes(decision)) throw new AppError(400, 'VALIDATION_ERROR', 'decision must be approved, rejected or pending.');
    if (decision === 'approved' && (asset.status !== 'ready' || !asset.primaryText)) {
      throw new AppError(409, 'NOT_READY', 'Only ready assets with copy can be approved.');
    }
    this._patchAsset(campaignId, asset.id, {approval: decision});
    return this.present(campaignId);
  }

  // ---------- read models ----------

  calendar(auth, campaignId) {
    const campaign = this._owned(auth, campaignId);
    return {campaignId, ...buildSchedule(campaign.assets, {startDate: this.now()})};
  }

  // Manual publishing package: approved assets only, with the files and copy to upload by hand.
  exportPackage(auth, campaignId) {
    const campaign = this._owned(auth, campaignId);
    const approved = campaign.assets.filter((a) => a.approval === 'approved');
    return {
      campaignId,
      merchantId: campaign.merchantId,
      productId: campaign.productId,
      note: 'Manual publishing only. Download the media, then paste the copy into each platform.',
      items: approved.map((a) => ({
        platform: a.platform,
        label: a.label,
        format: a.format,
        media: a.mediaUrls,
        copy: a.primaryText,
        hashtags: a.copy.instagram.hashtags,
        productUrl: a.productUrl,
        trackingUrl: a.trackingUrl,
        contentId: a.contentId,
      })),
      skipped: campaign.assets.filter((a) => a.approval !== 'approved').map((a) => ({platform: a.platform, approval: a.approval})),
    };
  }

  present(campaignId) {
    const c = this.c.store.get('campaigns', campaignId);
    if (!c) throw new AppError(404, 'CAMPAIGN_NOT_FOUND', `Campaign ${campaignId} not found.`);
    const costUsd = c.assets.reduce((s, a) => s + (a.costUsd || 0), 0);
    return {
      id: c.id,
      storageNotice: this.c.config.snapshotPreview ? 'Free preview: edits and approvals reset when the server restarts. Export approved content before leaving. Media regeneration is unavailable on this preview.' : null,
      merchantId: c.merchantId,
      productId: c.productId,
      videoContentId: c.videoContentId,
      objective: c.objective,
      status: c.status,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      generationMs: c.generationMs,
      costUsd: Math.round(costUsd * 1e6) / 1e6,
      counts: c.assets.reduce((acc, a) => ({...acc, [a.status]: (acc[a.status] || 0) + 1}), {}),
      assets: c.assets.map((a) => ({
        id: a.id,
        index: a.index,
        platform: a.platform,
        label: a.label,
        format: a.format,
        ratio: a.ratio,
        kind: a.kind,
        status: a.status,
        approval: a.approval,
        contentId: a.contentId,
        productUrl: a.productUrl,
        trackingUrl: a.trackingUrl,
        mediaUrls: a.mediaUrls,
        primaryText: a.primaryText,
        primaryTextEdited: a.primaryTextEdited,
        hashtags: a.copy.instagram.hashtags,
        copyVariant: a.copyVariant,
        reuse: a.reuse,
        renderMs: a.renderMs,
        costUsd: a.costUsd,
        generationMs: a.generationMs,
        error: a.error,
      })),
    };
  }

  // ---------- helpers ----------

  // Copy for one asset. Every link in the copy is the asset's tracked link, and the
  // blog also links to the shoppable player.
  _copy({product, video, headline, variant, trackingUrl}) {
    return buildCopy({
      product: this._productView(product),
      facts: product.facts || {},
      brand: this._brand(video),
      headline,
      variant,
      destinationUrl: trackingUrl,
      playerUrl: this._playerUrl(video),
    });
  }

  // Rebuilds every asset's copy from the current facts. Media is not touched.
  // Assets whose caption changed lose approval, so they are reviewed again.
  refreshCopy(campaignId) {
    const c = this.c.store.get('campaigns', campaignId);
    const product = this.c.store.get('products', `${c.merchantId}:${c.productId}`);
    const video = this.c.store.get('jobs', c.videoJobId);
    const headline = (video.inputProps.copy && video.inputProps.copy.headline) || product.name;
    const assets = c.assets.map((a) => {
      const copy = this._copy({product, video, headline, variant: a.copyVariant, trackingUrl: a.trackingUrl});
      const generated = PRIMARY_TEXT[a.platform](copy);
      const primaryText = a.primaryTextEdited ? a.primaryText : generated;
      const changed = primaryText !== a.primaryText;
      return {...a, copy, primaryText, approval: changed && a.approval === 'approved' ? 'pending' : a.approval};
    });
    this.c.store.update('campaigns', campaignId, {assets, updatedAt: this.now().toISOString()});
    return this.present(campaignId);
  }

  _playerUrl(video) {
    return `${this.c.config.publicBaseUrl}/player/${video.contentId}`;
  }

  _productView(product) {
    return {
      name: product.name,
      description: product.description || '',
      features: product.features || [],
      priceLabel: (product.priceIsFrom ? 'From ' : '') + formatINR(product.price),
      compareAtLabel: product.compareAtPrice ? formatINR(product.compareAtPrice) : null,
    };
  }

  _brand(video) {
    return {businessName: video.inputProps.brand.businessName, colors: video.inputProps.brand.colors};
  }

  _owned(auth, campaignId) {
    const c = this.c.store.get('campaigns', campaignId);
    if (!c || c.merchantId !== auth.merchantId) throw new AppError(404, 'CAMPAIGN_NOT_FOUND', `Campaign ${campaignId} not found.`);
    return c;
  }

  _asset(campaign, assetId) {
    const a = campaign.assets.find((x) => x.id === assetId);
    if (!a) throw new AppError(404, 'ASSET_NOT_FOUND', `Asset ${assetId} not found.`);
    return a;
  }

  _find(campaignId, platform) {
    return this.c.store.get('campaigns', campaignId).assets.find((a) => a.platform === platform);
  }

  _patchAsset(campaignId, assetId, patch) {
    const c = this.c.store.get('campaigns', campaignId);
    const assets = c.assets.map((a) => (a.id === assetId ? {...a, ...patch} : a));
    this.c.store.update('campaigns', campaignId, {assets, updatedAt: this.now().toISOString()});
  }
}

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', maximumFractionDigits: 0}).format(amount);
}

module.exports = {CampaignService, ASSET_PLAN};
