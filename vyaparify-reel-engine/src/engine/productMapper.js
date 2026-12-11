'use strict';

const {FPS} = require('../templates/shared/timing');
const {sha256} = require('./ids');

// Maps a validated merchant request plus catalogue product into the props a
// template receives. Templates never see raw merchant payloads.

function formatMoney(amount, currency = 'INR', locale = 'en-IN') {
  try {
    return new Intl.NumberFormat(locale, {style: 'currency', currency, maximumFractionDigits: 0}).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

// Adds attribution parameters to the merchant's checkout URL. The `vpc`
// parameter carries the contentId into the order so conversions can be tied to
// the video; merchant query parameters are preserved.
function buildAttributedCheckoutUrl(checkoutUrl, {contentId, templateId, variantId}) {
  const url = new URL(checkoutUrl);
  url.searchParams.set('vpc', contentId);
  url.searchParams.set('utm_source', 'vyaparify_reel');
  url.searchParams.set('utm_medium', 'shoppable_video');
  url.searchParams.set('utm_campaign', templateId);
  if (variantId) url.searchParams.set('vpv', variantId);
  return url.toString();
}

function buildRedirectUrl(publicBaseUrl, {contentId, productId, variantId}) {
  const base = `${publicBaseUrl}/r/${encodeURIComponent(contentId)}/${encodeURIComponent(productId)}`;
  return variantId ? `${base}?variant=${encodeURIComponent(variantId)}` : base;
}

function buildInputProps({request, product, contentId}) {
  const {templateId, durationSeconds, language, objective, merchantId, businessName, brand} = request;
  return {
    contentId,
    merchantId,
    templateId,
    durationSeconds,
    fps: FPS,
    language,
    objective,
    brand: {
      businessName,
      logoUrl: brand.logoUrl || null,
      colors: brand.colors,
    },
    product: {
      productId: product.productId,
      name: product.name,
      description: product.description || '',
      features: product.features || [],
      price: product.price,
      currency: product.currency,
      priceLabel: (product.priceIsFrom ? 'From ' : '') + formatMoney(product.price, product.currency),
      compareAtLabel: product.compareAtPrice ? formatMoney(product.compareAtPrice, product.currency) : null,
      checkoutUrl: buildAttributedCheckoutUrl(product.checkoutUrl, {contentId, templateId}),
      variants: (product.variants || []).map((v) => ({
        id: v.id,
        label: v.label,
        sku: v.sku || null,
        available: v.available !== false,
        price: typeof v.price === 'number' ? v.price : null,
      })),
    },
    media: {
      images: product.images.map((i) => ({url: i.url, role: i.role || null})),
      videos: (product.videos || []).map((v) => ({url: v.url})),
    },
    copy: request.copy || {},
    music: request.music ? {url: request.music.url, licenseId: request.music.licenseId} : null,
    voiceOver: request.voiceOver ? {url: request.voiceOver.url} : null,
  };
}

// Stable JSON with sorted keys, so equal inputs always produce the same fingerprint.
function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .filter((k) => value[k] !== undefined)
      .map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

// Fingerprint of the merchant-controlled creative inputs. Used to check that a
// render still matches the approved preview. It is computed from the request
// and catalogue product, not from the render props, because the render props
// embed the per-render contentId in the checkout link.
function fingerprintRequest({templateId, durationSeconds, language, objective, businessName, brand, copy, music, voiceOver, product}) {
  return sha256(
    stableStringify({
      templateId,
      durationSeconds,
      language,
      objective,
      businessName,
      brand,
      copy: copy || {},
      music: music || null,
      voiceOver: voiceOver || null,
      product: {
        productId: product.productId,
        name: product.name,
        description: product.description || '',
        features: product.features || [],
        price: product.price,
        priceIsFrom: Boolean(product.priceIsFrom),
        compareAtPrice: product.compareAtPrice ?? null,
        currency: product.currency,
        checkoutUrl: product.checkoutUrl,
        variants: product.variants || [],
        images: product.images,
        videos: product.videos || [],
      },
    }),
  );
}

module.exports = {
  formatMoney,
  buildAttributedCheckoutUrl,
  buildRedirectUrl,
  buildInputProps,
  fingerprintRequest,
  stableStringify,
};
