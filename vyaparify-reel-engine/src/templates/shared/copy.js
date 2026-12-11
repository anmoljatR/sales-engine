'use strict';

// On-screen copy per language and objective. Merchant overrides always win.
// Hindi strings need a Devanagari-capable font on the render host
// (Noto Sans Devanagari in the Docker image).
const STRINGS = {
  en: {
    cta: 'Shop Now',
    ctaSale: 'Shop the Sale',
    ctaLaunch: 'Shop the Drop',
    newArrival: 'New Arrival',
    saleTag: 'Festive Offer',
    dropTag: 'New Drop',
    craft: 'Handcrafted. Authentic. Yours.',
    fallbackSub: 'Crafted in colours that stay true to the fabric.',
    craftTag: 'Artisan Made',
    materialDetail: 'Handcrafted with precision.',
    collectionIntro: 'The Collection',
    availableIn: 'Available in',
    theLook: 'The Look',
    stylingTag: 'Style It Your Way',
    whyChoose: 'Why choose?',
    reason: 'Reason',
    hookUrgency: "Don't Miss This",
    limitedTime: 'Limited Time',
  },
  hi: {
    cta: 'अभी खरीदें',
    ctaSale: 'सेल खरीदें',
    ctaLaunch: 'नया कलेक्शन देखें',
    newArrival: 'नया आगमन',
    saleTag: 'त्योहारी ऑफ़र',
    dropTag: 'नया ड्रॉप',
    craft: 'हाथ से बना। असली। आपका।',
    fallbackSub: 'कपड़े के असली रंगों में बुना गया।',
    craftTag: 'दस्तकारी',
    materialDetail: 'सटीकता से हस्तनिर्मित।',
    collectionIntro: 'कलेक्शन',
    availableIn: 'उपलब्ध रंग',
    theLook: 'यह लुक',
    stylingTag: 'अपने तरीके से स्टाइल करें',
    whyChoose: 'क्यों चुनें?',
    reason: 'कारण',
    hookUrgency: 'यह मौका न गंवाएं',
    limitedTime: 'सीमित समय',
  },
};

function resolveCopy({language = 'en', objective = 'conversion', product = {}, copy = {}} = {}) {
  const t = STRINGS[language] || STRINGS.en;
  const ctaByObjective = {
    sale: t.ctaSale,
    launch: t.ctaLaunch,
    conversion: t.cta,
    awareness: t.cta,
  };
  const tagByObjective = {
    sale: t.saleTag,
    launch: t.dropTag,
    conversion: t.newArrival,
    awareness: t.newArrival,
  };
  return {
    headline: copy.headline || product.name || '',
    subheadline: copy.subheadline || tagByObjective[objective] || t.newArrival,
    cta: copy.cta || ctaByObjective[objective] || t.cta,
    tag: tagByObjective[objective] || t.newArrival,
    fallbackSub: t.fallbackSub,
    craft: t.craft,
    craftTag: t.craftTag,
    materialDetail: t.materialDetail,
    collectionIntro: t.collectionIntro,
    availableIn: t.availableIn,
    theLook: t.theLook,
    stylingTag: t.stylingTag,
    whyChoose: t.whyChoose,
    reason: t.reason,
    hookUrgency: t.hookUrgency,
    limitedTime: t.limitedTime,
  };
}

// Shortens text at a word boundary so nothing is cut mid-word.
function truncateWords(text, max) {
  const s = String(text || '').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[ ,;:.-]+$/, '') + '…';
}

module.exports = { resolveCopy, STRINGS, truncateWords };
