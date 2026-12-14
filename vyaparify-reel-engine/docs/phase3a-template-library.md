# Phase 3A: campaign video template library

This is a local preview implementation. Nothing in Phase 3A is automatically approved, published, committed, or deployed.

## Audit

All six requested scene implementations already existed. The registry also contains five older templates; those remain available. The six requested options are now grouped together inside campaign review. Product Reveal (`cinematic-reveal`) and its existing shared visual components remain unchanged.

The earlier new-template implementations had unsafe fallbacks: invented benefits, generic urgency, and brand colours presented as product colourways. The five newer templates now use distinct layouts built from a shared motion library and actual product data.

## Pilot eligibility

| Code | Template | Rani Pink pilot | Mandatory assets/data |
|---|---|---|---|
| T01 | Product Reveal | Eligible | Existing hero/detail image slots, product details and price. The same genuine photograph is explicitly reused, as in the original pilot. |
| T02 | Product Craftsmanship | Eligible | Genuine photograph with visible detail and two verified selling points. A crop is labelled as a crop. |
| T03 | Colour and Collection Showcase | Disabled | A distinct related product with its own authorised photograph, product ID, name, price and destination URL. |
| T04 | Styling and Lifestyle | Eligible | Genuine on-model/look photograph and verified styling guidance. |
| T05 | Three Reasons to Buy | Eligible | Genuine photograph and three distinct verified selling points. |
| T06 | Direct Sales Advertisement | Eligible | Genuine photograph, verified price and product destination. |

The pilot has one unique merchant photograph. Reusing it does not create additional photographs or colourways. The verified model photograph is used for styling; no replacement model, artificial product image, or recolouring is generated. All templates accept merchant identity, copy overrides, and product destinations. Optional assets and specific requirements are shown on every card.

Source: [merchant product page](https://id.vyaparify.com/nidhi-jain-kumar/product/rani-pink-crepe-bandhani-shirt-for-women-in-hand-block-foil-print). Price: From ₹6,500, with ₹7,500 shown as the compare-at value on the source listing; XL/XXL pricing remains stated in the supplied product facts. Human approval remains required.

## Shared animation architecture

`src/templates/shared/Phase3Motion.jsx` provides cinematic photo movement, animated typography, image masks, split compositions, labelled close-ups, background/accent transitions, information cards, brand introduction, price reveal and purchase CTA. It never recolours a product photograph. The five narratives in `Phase3Scenes.jsx` use different scene counts, timing, visual hierarchy and sales objectives. The Product Reveal scene is not routed through this new module.

Dimensions remain 1080 × 1920 at 30 FPS. Supported durations are 10, 15, 20 and 30 seconds. Content stays inside the existing safe-zone dimensions. Phase 3A campaign requests omit music and voice-over; the newer templates reject audio inputs.

## Review workflow

Run `node pilot/phase3-review.js`, then open:

http://127.0.0.1:4300/campaign/cmp_vQPlLcUMhCaNbYs-

Use the existing local merchant key from `pilot/data/merchant-key.txt`, never the Render API key. The runner clones the existing pilot database into `pilot/data/phase3/db.json` and uses the original output directory for source media. It creates only missing, eligible, unapproved video previews.

Each card provides playback, available copy controls, duration, individual regeneration and explicit approval. Inputs edited after rendering disable approval until regenerated. Unsaved edits and playback are preserved during status polling. The supporting-line control is omitted where the preserved template does not use it. The original campaign assets remain below the template library.

New authenticated routes:

- `GET /v1/campaigns/:id/templates`: all six options, eligibility, destinations and latest campaign-scoped previews.
- `POST /v1/campaigns/:id/template-previews`: enqueue one silent playable preview through the existing engine.

The existing preview approval endpoint is reused. Preview video generation does not create a final published video or a shoppable content ID. An eventual approved final render still uses the existing approval fingerprint check and video workflow. Extended fingerprints include product facts and related-product data; old preview fingerprints retain compatibility. Collection manifests preserve each related product's own destination and timing cues.

## Validation artifacts

The local, Git-ignored `pilot/data/phase3/` directory holds:

- `validation.json`: measured dimensions, FPS, duration, absence of audio, price/link checks, file sizes, render times and preview URLs.
- `resources.json`: sampled server/render-process-tree memory and CPU measurements. Sampling excludes processes that start and exit between observations; CPU is therefore a lower bound.
- `report.json`: current eligibility and preview state.
- `Txx-storyboard.png` and `Txx-price.png`: actual extracted video frames.
- `campaign-desktop.png` and `campaign-mobile.png`: actual local UI screenshots.
- `ui-checks.json`: browser checks for six cards, disabled eligibility, edit preservation, approval protection and JavaScript errors.
- `test-results.txt`: complete test output.

Individual preview metrics also include renderer Node-process CPU and peak RSS. These are explicitly scoped and do not claim to include Chromium/FFmpeg. Use `resources.json` for sampled whole-tree consumption.

The full explicit-file test run has 47 passing tests and one pre-existing failure in the unchanged campaign-copy test (a missing `#Saree` hashtag). The template, API, queue, approval, attribution and shoppable-video regression tests pass. The default package test command did not discover tests correctly in this Windows environment; tests were invoked by filename.