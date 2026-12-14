'use strict';

// Renders one template's static formats for approval, from product data.
//   node pilot/render-formats.js [templateId,templateId,...] [product.json] [extra.json]
// product.json and extra.json default to the pilot fixtures. Local photo and
// cutout files are read from pilot/design/luxury-editorial/assets.

const fs = require('node:fs');
const path = require('node:path');
const {bundle} = require('@remotion/bundler');
const {openBrowser, renderStill, selectComposition} = require('@remotion/renderer');
const {buildInputProps} = require('../src/engine/productMapper');
const {FORMATS} = require('../src/formats/formats');

(async () => {
  const templateIds = (process.argv[2] || 'crafted-perfection').split(',');
  const fixture = require(path.resolve(process.argv[3] || path.join(__dirname, 'fixtures/rani-pink-shirt.json')));
  const extra = require(path.resolve(process.argv[4] || path.join(__dirname, 'fixtures/rani-pink-collection.json')));
  const assets = path.join(__dirname, 'design/luxury-editorial/assets');
  // Sibling product photos, when present locally, stand in for their listing URLs.
  const local = path.join(assets, 'collection');
  const serveUrl = await bundle({entryPoint: path.join(__dirname, '../src/remotion/index.jsx'), publicDir: assets});
  // One browser for every still: launching one per image is the slow part.
  const puppeteerInstance = await openBrowser('chrome');
  for (const templateId of templateIds) {
  const out = path.join(__dirname, 'output/formats', templateId);
  fs.mkdirSync(out, {recursive: true});

  const product = {...fixture.product, productId: fixture.productId, facts: {...fixture.facts, ...extra.facts}, relatedProducts: extra.relatedProducts || [], editorial: {cutoutUrl: 'cutout.png'}};
  const props = buildInputProps({
    request: {templateId, durationSeconds: 15, language: 'en', objective: 'conversion', merchantId: fixture.merchantId, businessName: fixture.businessName, brand: {colors: fixture.brand.colors}, copy: templateId === 'colour-symphony' ? {cta: 'Shop the colours'} : templateId === 'fashion-editorial' ? {cta: 'Shop the story'} : templateId.startsWith('flagship') ? fixture.copy : {cta: 'Shop the shirt'}},
    product,
    contentId: 'formats',
  });
  props.media.images = [{url: '/public/hero.webp', role: 'look'}];
  props.media.cutout = {url: '/public/cutout.png'};
  (props.collection || []).forEach((item) => {
    if (fs.existsSync(path.join(local, item.productId + '.webp'))) item.imageUrl = '/public/collection/' + item.productId + '.webp';
  });

  for (const [format, spec] of Object.entries(FORMATS)) {
    for (let slide = 0; slide < (spec.slides || 1); slide += 1) {
      const inputProps = {...props, format, slide};
      const composition = await selectComposition({serveUrl, id: 'template-format', inputProps, puppeteerInstance});
      const name = spec.slides ? `${format}-${slide + 1}` : format;
      await renderStill({composition, serveUrl, inputProps, puppeteerInstance, output: path.join(out, `${name}.png`)});
      console.log('rendered', templateId, name, `${composition.width}x${composition.height}`);
    }
  }
  }
  await puppeteerInstance.close({silent: true});
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
