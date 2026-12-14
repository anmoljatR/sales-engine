'use strict';

// Static marketing formats shared by every template. Reels, Facebook Reels,
// YouTube Shorts and shoppable video reuse the template's MP4 and are not here.
const FORMATS = {
  'instagram-post': {width: 1080, height: 1350},
  'instagram-carousel': {width: 1080, height: 1350, slides: 4},
  'instagram-story': {width: 1080, height: 1920},
  'facebook-post': {width: 1080, height: 1350},
  'pinterest-pin': {width: 1000, height: 1500},
  'whatsapp-creative': {width: 1080, height: 1080},
  'blog-cover': {width: 1200, height: 630},
};

// A template may override a size without affecting the others.
const OVERRIDES = {'festive-edit': {'facebook-post': {width: 1080, height: 1080}}};
const formatSpec = (format, templateId) => ({...FORMATS[format], ...OVERRIDES[templateId]?.[format]});

module.exports = {FORMATS, formatSpec};
