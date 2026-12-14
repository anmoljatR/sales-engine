'use strict';

// Platform definitions: one row per asset type. `source` and `medium` become the
// utm_source / utm_medium values; `format` is the physical asset format.
const PLATFORMS = {
  'instagram-reel': {source: 'instagram', medium: 'reel', label: 'Instagram Reel', format: '1080x1920 MP4', ratio: '9:16'},
  'instagram-carousel': {source: 'instagram', medium: 'carousel', label: 'Instagram Carousel', format: '1080x1350 slides', ratio: '4:5'},
  'instagram-post': {source: 'instagram', medium: 'post', label: 'Instagram Post', format: '1080x1350 image', ratio: '4:5'},
  'instagram-story': {source: 'instagram', medium: 'story', label: 'Instagram Story', format: '1080x1920 image', ratio: '9:16'},
  'facebook-reel': {source: 'facebook', medium: 'reel', label: 'Facebook Reel', format: '1080x1920 MP4', ratio: '9:16'},
  'facebook-product-post': {source: 'facebook', medium: 'product_post', label: 'Facebook Product Post', format: '1080x1080 image', ratio: '1:1'},
  'youtube-short': {source: 'youtube', medium: 'short', label: 'YouTube Short', format: '1080x1920 MP4', ratio: '9:16'},
  'shoppable-video': {source: 'vyaparify_player', medium: 'shoppable_video', label: 'Shoppable Video (player)', format: 'web player', ratio: '9:16'},
  'seo-shopping-blog': {source: 'vyaparify_blog', medium: 'blog', label: 'SEO Shopping Blog', format: 'article', ratio: null},
  'pinterest-pin': {source: 'pinterest', medium: 'pin', label: 'Pinterest Pin', format: '1000x1500 image', ratio: '2:3'},
  'whatsapp-campaign': {source: 'whatsapp', medium: 'campaign', label: 'WhatsApp Campaign', format: 'message + image', ratio: '1:1'},
};

// Adds attribution parameters to a destination URL. Existing query parameters are kept.
function buildTrackedUrl(base, {platform, campaignId, assetContentId}) {
  const p = PLATFORMS[platform];
  if (!p) throw new Error(`Unknown platform ${platform}`);
  const url = new URL(base);
  url.searchParams.set('utm_source', p.source);
  url.searchParams.set('utm_medium', p.medium);
  url.searchParams.set('utm_campaign', campaignId);
  url.searchParams.set('utm_content', platform);
  url.searchParams.set('vpc', assetContentId);
  return url.toString();
}

module.exports = {PLATFORMS, buildTrackedUrl};
