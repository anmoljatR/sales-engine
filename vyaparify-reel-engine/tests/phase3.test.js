'use strict';

const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  fsp = require('node:fs/promises'),
  os = require('node:os'),
  path = require('node:path');
const {
  LIBRARY,
  eligibility
} = require('../src/templates/library');
const {
  createContainer
} = require('../src/container');
const {
  loadConfig
} = require('../src/config');
const {
  fingerprintRequest
} = require('../src/engine/productMapper');
const fixture = require('../pilot/fixtures/rani-pink-shirt.json');
const product = {
  ...fixture.product,
  productId: fixture.productId,
  facts: fixture.facts
};
test('nine curated campaign options; duplicate photos never manufacture a collection', () => {
  assert.deepEqual(LIBRARY.map(t => t.id), ['minimalist-perfection', 'luxury-editorial', 'flagship-reveal-v2', 'fashion-editorial', 'colour-symphony', 'flagship-reveal', 'crafted-perfection', 'festive-edit', 'lifestyle-edit']);
  assert.equal(eligibility('colour-collection', product).eligible, false);
  assert.equal(eligibility('three-reasons', {
    ...product,
    features: ['Same', 'Same', 'Same']
  }).eligible, false);
  assert.equal(eligibility('styling-lifestyle', {
    ...product,
    images: [{
      url: 'photo',
      role: 'hero'
    }]
  }).eligible, false);
  assert.equal(eligibility('direct-sales', {
    ...product,
    price: undefined
  }).eligible, false);
  assert.equal(eligibility('colour-collection', {
    ...product,
    relatedProducts: [{
      productId: 'other',
      name: 'Verified piece',
      price: 200,
      imageUrl: 'different.jpg',
      checkoutUrl: 'https://shop.test/other'
    }]
  }).eligible, true);
});
test('approval fingerprint includes related product links and styling facts', () => {
  const input = {
    ...fixture,
    product,
    templateId: 'styling-lifestyle',
    durationSeconds: 15
  };
  const changed = {
    ...input,
    product: {
      ...product,
      facts: {
        styling: 'Changed guidance'
      }
    }
  };
  assert.notEqual(fingerprintRequest(input), fingerprintRequest(changed));
  assert.equal(fingerprintRequest(input, {
    includeExtended: false
  }), fingerprintRequest(changed, {
    includeExtended: false
  }));
});
test('campaign playable preview stays unapproved and uses existing queue, metrics and ownership', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase3-test-'));
  t.after(() => fsp.rm(dir, {
    recursive: true,
    force: true
  }));
  const c = createContainer({
    config: loadConfig({
      PORT: '0',
      DB_FILE: '',
      DATA_DIR: dir,
      WORK_DIR: path.join(dir, 'work'),
      OUTPUT_DIR: path.join(dir, 'out')
    }),
    logger: {
      info() {},
      warn() {},
      error() {},
      debug() {}
    },
    ffmpeg: null,
    assets: {
      async prepare({
        inputProps,
        workDir
      }) {
        await fsp.mkdir(workDir, {
          recursive: true
        });
        return {
          inputProps
        };
      }
    },
    renderer: {
      async render({
        outputPath
      }) {
        await fsp.writeFile(outputPath, 'mock-video');
        return {
          resourceUsage: {
            maxRSS: 1024
          }
        };
      },
      async still({
        outputPath
      }) {
        await fsp.writeFile(outputPath, 'mock-poster');
      }
    }
  });
  const auth = {
    merchantId: fixture.merchantId
  };
  c.engine.upsertProduct(auth, fixture.productId, product);
  c.store.put('jobs', 'source', {
    id: 'source',
    inputProps: {
      brand: {
        ...fixture.brand,
        businessName: fixture.businessName
      }
    }
  });
  c.store.put('campaigns', 'campaign', {
    id: 'campaign',
    merchantId: fixture.merchantId,
    productId: fixture.productId,
    videoJobId: 'source'
  });
  assert.throws(() => c.campaigns.templateOptions({
    merchantId: 'other'
  }, 'campaign'));
  assert.throws(() => c.campaigns.createTemplatePreview(auth, 'campaign', {
    templateId: 'colour-symphony'
  }), /related products/);
  assert.throws(() => c.campaigns.createTemplatePreview(auth, 'campaign', {
    templateId: 'three-reasons'
  }), /campaign templates/);
  const p = c.campaigns.createTemplatePreview(auth, 'campaign', {
    templateId: 'flagship-reveal',
    durationSeconds: 10,
    copy: {
      headline: 'Verified hook'
    }
  });
  assert.equal(c.store.get('previews', p.id).status, 'queued');
  await c.worker.handle(p.id);
  const final = c.engine.getPreview(auth, p.id);
  assert.equal(final.status, 'completed');
  assert.equal(final.approvedAt, null);
  assert.match(final.videoUrl, /mp4$/);
  assert.match(final.imageUrl, /png$/);
  assert.equal(final.metrics.outputBytes, 10);
  assert.equal(final.metrics.resourceUsage.maxRSS, 1024);
  assert.equal(c.campaigns.templateOptions(auth, 'campaign').templates.find(t => t.id === 'flagship-reveal').preview.id, p.id);
  await c.store.close();
});
test('collection cards keep separate product destinations and attributed checkout', () => {
  const {
    buildInputProps
  } = require('../src/engine/productMapper');
  const related = {
    productId: 'related',
    name: 'Verified related product',
    price: 7000,
    currency: 'INR',
    imageUrl: 'https://merchant.test/related.jpg',
    checkoutUrl: 'https://merchant.test/products/related'
  };
  const c = createContainer({
    config: loadConfig({
      DB_FILE: ''
    })
  });
  const inputProps = buildInputProps({
    request: {
      ...fixture,
      templateId: 'colour-collection',
      durationSeconds: 15
    },
    product: {
      ...product,
      relatedProducts: [related]
    },
    contentId: 'test-content'
  });
  c.store.put('jobs', 'test-job', {
    id: 'test-job',
    kind: 'video',
    status: 'completed',
    merchantId: fixture.merchantId,
    templateId: 'colour-collection',
    inputProps,
    durationSeconds: 15,
    outputUrl: 'https://merchant.test/video.mp4'
  });
  c.store.put('contentIds', 'test-content', {
    jobId: 'test-job'
  });
  const manifest = c.engine.getManifest('test-content');
  assert.equal(manifest.cards.length, 2);
  assert.equal(manifest.cards[1].productId, 'related');
  assert.equal(manifest.cues[1].cardIndex, 1);
  const destination = new URL(c.engine.resolveCheckout('test-content', 'related'));
  assert.equal(destination.pathname, '/products/related');
  assert.equal(destination.searchParams.get('vpc'), 'test-content');
  assert.throws(() => c.engine.resolveCheckout('test-content', 'unrelated'));
});

test('luxury editorial needs a checked cutout and verified copy; only it receives the cutout', () => {
  const {buildInputProps} = require('../src/engine/productMapper');
  const facts = {...product.facts, ...require('../pilot/fixtures/rani-pink-collection.json').facts};
  assert.equal(eligibility('luxury-editorial', {...product, facts}).eligible, false);
  const ready = {...product, facts, editorial: {cutoutUrl: 'https://merchant.test/cutout.png'}};
  assert.equal(eligibility('luxury-editorial', ready).eligible, true);
  const props = templateId => buildInputProps({request: {...fixture, templateId, durationSeconds: 20}, product: ready, contentId: 'c'});
  assert.equal(props('luxury-editorial').media.cutout.url, ready.editorial.cutoutUrl);
  assert.equal(props('direct-sales').media.cutout, null);
});

test('crafted template needs a checked cutout and verified page copy', () => {
  const facts = {...product.facts, ...require('../pilot/fixtures/rani-pink-collection.json').facts};
  const ready = {...product, facts, editorial: {cutoutUrl: 'https://merchant.test/cutout.png'}};
  assert.equal(eligibility('crafted-perfection', ready).eligible, true);
  assert.equal(eligibility('crafted-perfection', {...ready, editorial: undefined}).eligible, false);
  assert.equal(eligibility('crafted-perfection', {...ready, facts: product.facts}).eligible, false);
});

test('every curated template has a static design, and approving artwork never releases a video', async t => {
  const fsx = require('node:fs');
  const themes = fsx.readFileSync(path.join(__dirname, '../src/formats/themes/index.js'), 'utf8');
  for (const template of LIBRARY) assert.ok(themes.includes("'" + template.id + "':"), template.id);
  const dir = fsx.mkdtempSync(path.join(os.tmpdir(), 'formats-test-'));
  t.after(() => fsp.rm(dir, {recursive: true, force: true}));
  const rendered = [];
  const c = createContainer({
    config: loadConfig({PORT: '0', DB_FILE: '', DATA_DIR: dir, WORK_DIR: path.join(dir, 'work'), OUTPUT_DIR: path.join(dir, 'out')}),
    logger: {info() {}, warn() {}, error() {}, debug() {}},
    ffmpeg: null,
    assets: {async prepare({inputProps, workDir}) { await fsp.mkdir(workDir, {recursive: true}); return {inputProps}; }},
    renderer: {async still({outputPath, inputProps}) { rendered.push(inputProps.format); await fsp.writeFile(outputPath, 'png'); }, async render() { throw new Error('no video expected'); }}
  });
  const auth = {merchantId: fixture.merchantId};
  c.engine.upsertProduct(auth, fixture.productId, product);
  c.store.put('jobs', 'source', {id: 'source', inputProps: {brand: {...fixture.brand, businessName: fixture.businessName}}});
  c.store.put('campaigns', 'campaign', {id: 'campaign', merchantId: fixture.merchantId, productId: fixture.productId, videoJobId: 'source'});
  const queued = c.campaigns.createTemplateFormats(auth, 'campaign', {templateId: 'flagship-reveal'});
  await c.worker.handle(queued.id);
  const done = c.engine.getPreview(auth, queued.id);
  assert.equal(done.status, 'completed');
  assert.equal(done.assets.length, 10);
  assert.equal(rendered.length, 10);
  assert.equal(done.approvedAt, null);
  const card = c.campaigns.templateOptions(auth, 'campaign').templates.find(x => x.id === 'flagship-reveal');
  assert.equal(card.preview, null);
  assert.equal(card.marketing.id, queued.id);
  c.engine.approvePreview(auth, queued.id);
  assert.throws(() => c.engine._assertPreviewApproved({previewId: queued.id, merchantId: fixture.merchantId}, product), /static formats/);
  await c.store.close();
});

test('festive edit: verified copy only, square Facebook post, no unverified strikethrough in captions', () => {
  const {formatSpec} = require('../src/formats/formats');
  assert.equal(formatSpec('facebook-post', 'festive-edit').height, 1080);
  assert.equal(formatSpec('facebook-post', 'luxury-editorial').height, 1350);
  const facts = {...product.facts, ...require('../pilot/fixtures/rani-pink-collection.json').facts};
  const ready = {...product, facts, editorial: {cutoutUrl: 'https://merchant.test/cutout.png'}};
  assert.equal(eligibility('festive-edit', ready).eligible, true);
  assert.equal(eligibility('festive-edit', {...ready, facts: product.facts}).eligible, false);
  const {CampaignService} = require('../src/campaign/service');
  const service = new CampaignService({container: {store: {get: () => ({inputProps: {brand: {businessName: fixture.businessName}}})}, templates: new Map(), engine: {}}});
  const copy = service._templateCopy({id: 'c1'}, ready, {id: 'festive-edit', code: 'F07'}, null);
  for (const text of Object.values(copy.captions)) assert.doesNotMatch(text, /MRP|7,500\)/);
  assert.match(copy.links['instagram-post'], /utm_medium=post/);
});

test('lifestyle edit needs a checked cutout, verified copy and a styling note', () => {
  const facts = {...product.facts, ...require('../pilot/fixtures/rani-pink-collection.json').facts};
  const ready = {...product, facts, editorial: {cutoutUrl: 'https://merchant.test/cutout.png'}};
  assert.equal(eligibility('lifestyle-edit', ready).eligible, true);
  assert.equal(eligibility('lifestyle-edit', {...ready, facts: {...facts, stylingNote: ''}}).eligible, false);
});

test('Claude text is reviewed before use, screened for claims, and never touches F07 fields', async () => {
  const {FIELDS, MODEL, readApiKey} = require('../src/ai/claudeCopy');
  for (const locked of ['colourName', 'shortFeatures', 'festiveOpening']) assert.equal(FIELDS[locked], undefined);
  assert.equal(readApiKey({ANTHROPIC_API_KEY: 'k'}), 'k');
  const reply = Object.fromEntries(Object.entries(FIELDS).map(([n, r]) => [n, r.lines ? Array(r.lines).fill('Soft') : 'Soft crepe']));
  reply.completeTitle = '50% off today';
  let sent;
  const {CampaignService} = require('../src/campaign/service');
  const data = {campaigns: {c1: {id: 'c1', merchantId: fixture.merchantId, productId: fixture.productId}}, products: {[fixture.merchantId + ':' + fixture.productId]: {...product, facts: {...product.facts}}}};
  const store = {get: (c, id) => data[c][id], update: (c, id, patch) => Object.assign(data[c][id], patch)};
  const claudeClient = {messages: {async create(request) { sent = request; return {model: MODEL, id: 'msg_1', stop_reason: 'end_turn', usage: {input_tokens: 3000, output_tokens: 800}, content: [{type: 'thinking', thinking: ''}, {type: 'text', text: JSON.stringify(reply)}]}; }}};
  const service = new CampaignService({container: {store, claudeClient}});
  const auth = {merchantId: fixture.merchantId};
  const result = await service.claudeSuggest(auth, 'c1');
  assert.equal(sent.model, 'claude-haiku-5-5');
  assert.equal(result.fields.completeTitle, undefined);
  assert.equal(result.rejected[0].name, 'completeTitle');
  assert.equal(result.proof.costUsd, 0.0007);
  const stored = data.products[fixture.merchantId + ':' + fixture.productId];
  assert.equal(stored.facts.printTitle, undefined);
  service.claudeApply(auth, 'c1');
  assert.equal(data.products[fixture.merchantId + ':' + fixture.productId].facts.printTitle, 'Soft crepe');
});
