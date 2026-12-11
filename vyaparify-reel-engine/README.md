# Vyaparify Reel Engine

An API-driven engine that turns a merchant's product data into vertical (1080×1920) product videos for
Instagram Reels, Facebook Reels, YouTube Shorts and shoppable web players. It is built with React and
Remotion for rendering, FFmpeg for media preparation, and Node.js for the API, queue and webhooks.

Built first for the **Nidhi Jain Kumar Bandhani shirt collection**. Product photos and footage are never altered:
no colour grading on product images, and the merchant's own files are used throughout.

```
                 ┌────────────────────────── Node.js process ──────────────────────────┐
 Merchant ──────►│ Express API ─► Engine ─► JobQueue (N slots) ─► RenderWorker          │
 (Bearer key)    │   │  auth, validation,      │                   │  1. AssetPipeline │──► FFmpeg
                 │   │  preview gate,          │                   │     (download,    │    (images,
                 │   │  idempotency            │                   │      normalise)   │     clips)
                 │   ▼                         │                   │  2. fork() ──────────► render-child (Chromium + Remotion)
                 │ JSON store (atomic)         │                   │  3. Storage (local|S3)
                 │   ▲                         │                   │  4. Webhooks (signed, retried)
                 │   └── status, metrics ◄─────┴───────────────────┘
                 │ /player/:contentId  ◄── shoppable player (product cards, variants, Buy Now)
                 │ /r/:contentId/:pid  ──► click attribution ──► merchant checkout (vpc, vpv, utm)
                 └─────────────────────────────────────────────────────────────────────┘
```

---

## What is included

| Area | Status |
|------|--------|
| Six reusable templates (Cinematic Reveal, Editorial Lookbook, Macro Fabric, Look Carousel, Drop Countdown, Sale Tag) | Done. Each is a folder, discovered automatically |
| Durations 10, 15, 20, 30 s; vertical 1080×1920 MP4 at 30 fps | Done (per-template allowed durations) |
| Cross-transitions, Ken Burns push and pan, spring-animated typography | Done |
| Product price, compare-at price, variants, purchase CTA | Done |
| Safe zones for Reels, Shorts and YouTube overlays | Done (`SafeArea`) |
| Commercially licensed music | Supported. Requires `music.url` and `music.licenseId`. **No music is bundled** |
| Optional voice-over | Supported as an uploaded track. **Text-to-speech is not included** |
| REST API, async render queue, concurrent render processes | Done |
| Status and webhook notifications (signed, retried) | Done (`video.rendering`, `video.completed`, `video.failed`) |
| Merchant-level access control | Done (hashed Bearer keys, merchant scoping) |
| Cloud storage | S3-compatible driver (AWS S3, R2, MinIO). Local driver for development |
| Template preview and approval | Done. Approval is bound to the exact request |
| Product-to-video mapping | Done (`/v1/products/:id/videos`) |
| Unique content IDs and sales attribution | Done (`vpc` on every link, clicks and conversions) |
| Automatic retry and error classification | Done (transient retried with backoff; permanent fail fast) |
| Rendering cost and time monitoring | Done (`/v1/metrics`, per-video metrics) |
| Shoppable player | Done (`/player/:contentId`, dependency-free) |
| Demo, API docs, tests, deployment config | Done (see below) |

---

## Quick start

Requirements: **Node.js 20.9+** (22 recommended), **FFmpeg** on your `PATH`, and enough RAM for Chromium
(about 2 GB free per concurrent render).

```bash
npm install
npm test                 # 40 tests: unit, pipeline, and end-to-end API with fakes at the edges
npm run demo             # real render: six previews, one approved full video, webhook, click, conversion
npm start                # API on http://localhost:4000
```

`npm run demo` writes to `output/demo/`:

- `nidhi-jain-kumar/<contentId>.mp4`: the rendered 15-second video
- `nidhi-jain-kumar/previews/*.png`: one still per template, plus `contact-sheet.png`
- It prints the player URL, Buy Now link (with the variant and attribution parameters), attribution figures,
  render timings, and whether the webhook signature verified.

> **The demo uses placeholder media** (FFmpeg test patterns) and placeholder catalogue values. Replace them with the
> merchant's real photos and confirmed details before publishing. See [Before going live](#before-going-live).

### Create a merchant and API key

```bash
npm run merchant:create -- --id nidhi-jain-kumar --name "Nidhi Jain Kumar"
```

The API key and webhook secret are printed once. Only hashes are stored.

---

## Configuration

Copy `.env.example` to `.env`. The most important settings:

| Variable | Default | Purpose |
|----------|---------|---------|
| `PUBLIC_BASE_URL` | `http://localhost:4000` | Base for every URL the API returns |
| `STORAGE_DRIVER` | `local` | `local` or `s3` |
| `S3_BUCKET`, `S3_REGION`, `S3_PUBLIC_BASE_URL` | | Required for `s3` |
| `RENDER_CONCURRENCY` | `2` | Renders in parallel (each is one Chromium process) |
| `RENDER_FRAME_CONCURRENCY` | `2` | Frame-capture tabs inside one render |
| `RENDER_MAX_ATTEMPTS` | `3` | Attempts for transient failures |
| `REQUIRE_APPROVED_PREVIEW` | `false` | Set `true` in production to force preview approval |
| `ALLOW_PRIVATE_ASSET_URLS` | `false` | Keep `false` in production (blocks SSRF to private hosts) |
| `COST_COMPUTE_PER_SECOND_USD` | `0.0005` | Cost estimate per render second. Use your real rate |
| `FFMPEG_PATH`, `FFPROBE_PATH` | `ffmpeg`, `ffprobe` | Binary locations |

---

## Using the API

Full reference: **[docs/API.md](docs/API.md)**. The essentials:

```bash
# Catalogue
curl -X PUT $API/v1/products/bandhani-shirt-01 -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" -d @product.json

# Preview → approve → render (the render repeats the approved request, adding previewId)
curl -X POST $API/v1/previews -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" -d @request.json
curl -X POST $API/v1/previews/$PREVIEW/approve -H "Authorization: Bearer $KEY"
curl -X POST $API/v1/videos -H "Authorization: Bearer $KEY" -H "Idempotency-Key: $ORDER" -H "Content-Type: application/json" \
     -d '{...request, "previewId": "'$PREVIEW'", "callbackUrl": "https://hooks.example.com/vyaparify"}'
```

Templates are listed at `GET /v1/templates`. Template authoring: **[docs/TEMPLATES.md](docs/TEMPLATES.md)**.

### Shoppable player

Open `GET /player/<contentId>` or embed it in an iframe. The player:

- plays the video and shows a product card while its cue window is active
- lets the shopper pick a variant (sold-out variants are disabled)
- sends Buy Now through `/r/...`, which records the click and redirects to the merchant's checkout with
  `vpc`, `vpv` and UTM parameters
- dispatches `vyaparify:impression` and `vyaparify:buy-click` events for your analytics

### Generate a campaign for another product

The pilot accepts a product fixture at each step. A fixture should contain the product's published details,
verified facts, image URLs, and checkout URL. For example, the Red Chinon saree page is recorded in
`pilot/fixtures/red-chinon-saree.json`.

Run these commands from the repository root:

```bash
node pilot/run-previews.js fixtures/red-chinon-saree.json
```

Review the six template previews under `pilot/output/previews/<productId>/`. After choosing a preview, render
the final video (this command approves the selected preview before rendering):

```bash
node pilot/render-final.js cinematic-reveal fixtures/red-chinon-saree.json
```

Then generate the campaign assets from that product's approved video:

```bash
node pilot/run-campaign.js fixtures/red-chinon-saree.json
```

The campaign review URL is printed by the last command. The generated copy uses product fields and fixture facts;
it does not call Claude or another text-generation API. Preview generation reuses the pilot database and does not
clear existing pilot data or output.

---

## Architecture notes

- **Templates are isolated from infrastructure.** `src/templates/<id>/` holds a `manifest.js` (Node side) and a
  `Scene.jsx` (Remotion side). `src/remotion/templateModules.js` finds them with webpack's `require.context`. The
  engine, queue, storage and API never import a template.
- **Renders are process-isolated.** Each render runs in a child process (`src/render/render-child.js`). The parent
  builds the Remotion bundle once and passes its URL to the child. A crash, hang or Chromium failure fails one render
  and is retried. It does not stop the API. An earlier in-process design lost HTTP connections when several Chromium
  instances launched at once; isolating the render fixed that.
- **Preview approval is bound to the request.** The fingerprint covers the template, duration, objective, copy,
  music, voice-over, brand and catalogue product. It excludes `contentId`, which differs per render.
- **Asset handling.** Remote assets must be `https://`. Private and loopback hosts are refused unless explicitly
  allowed. Images are downscaled to 2160 px. Clips are transcoded to 1080×1920 H.264, 30 fps, without audio, and
  capped at 8 s. Output duration is checked with ffprobe (±0.25 s).
- **Retries.** Transient failures (network, Chromium, timeouts) retry with exponential backoff. Permanent failures
  (404 assets, bad formats, undecodable media) fail immediately with a stable `error.code`.
- **Restarts.** Jobs interrupted by a restart go back to `queued` on boot.

---

## Testing

```bash
npm test
```

| File | Covers |
|------|--------|
| `tests/core.test.js` | Scene timing maths, template contract for all six templates, validation rules, price formatting, attribution URLs, preview fingerprints, metrics, JSON store, queue concurrency and re-enqueue, webhook signing and retries |
| `tests/assets.test.js` | SSRF host checks, source resolution, FFmpeg argument builders, asset pipeline (download, normalise, URL rewriting, error classes, size limits), storage key safety, real FFmpeg round-trip (skipped if FFmpeg is absent) |
| `tests/api.test.js` | HTTP end-to-end with the real app, engine, queue and worker. Faked: FFmpeg, Remotion, asset fetch and webhook transport. Covers auth, validation codes, full flow, attribution, idempotency, retries, permanent failure, preview gating and mismatch |

Real Remotion rendering is covered by `npm run demo`, which renders six previews and one full video.

---

## Deployment

### Docker (single host)

```bash
cp .env.example .env
docker compose up --build
```

The image (`Dockerfile`) includes Node 22, FFmpeg, the Chromium runtime libraries and Noto fonts (for Devanagari
Hindi copy). It runs as a non-root user and exposes `/healthz`.

### Render

`deploy/render.yaml` is a Render blueprint with a persistent disk for `/data`. Set `PUBLIC_BASE_URL`,
`S3_BUCKET` and the other `sync: false` values in the dashboard. Use at least the **standard** plan (2 GB RAM).

### Scaling

- Raise `RENDER_CONCURRENCY` to match the RAM on the host, about 500 MB per render.
- For more throughput, run several containers. They must share the database and storage, which means replacing the
  JSON file store with Postgres and the in-process queue with Redis or BullMQ. The store and queue sit behind small
  interfaces (`src/engine/jobStore.js`, `src/engine/queue.js`) so that swap is contained.

---

## Before going live

**Content and rights**

- [ ] Replace the placeholder photos in `demo/assets/` with the merchant's authentic Bandhani photography and footage
- [ ] Confirm the business name (the demo uses "Nidhi Jain Kumar"), brand colours, price, compare-at price, sizes
      and availability from the merchant
- [ ] Replace `https://example.com/checkout/...` in `demo/fixtures/bandhani-shirt.json` with the real Vyaparify
      checkout URL. The engine adds `vpc` and `vpv` to it
- [ ] Source background music under a commercial licence. Record each licence and pass its id as `music.licenseId`
- [ ] If you want voice-over, generate it with an approved voice service and pass the track as `voiceOver.url`

**Licensing**

- [ ] Remotion is licensed separately from this code. Check its licence terms for commercial use, which depend on
      company size, before deploying: <https://www.remotion.dev/license>

**Operations**

- [ ] Set `REQUIRE_APPROVED_PREVIEW=true` and `ALLOW_PRIVATE_ASSET_URLS=false`
- [ ] Move storage to S3 and test a real bucket upload. It is implemented and unit-tested with an injected client,
      but has not been run against a live bucket
- [ ] Replace the JSON file store (`DB_FILE`) with a database before running more than one instance
- [ ] Set `COST_COMPUTE_PER_SECOND_USD` to your real compute price

### Known limitations

- **Single-instance state.** The JSON store and in-process queue are correct for one instance. They are not
  multi-node safe.
- **No text-to-speech and no music library.** Voice-over and music are supplied as files.
- **Hindi.** Needs a Devanagari font on the render host. The Docker image installs Noto. Local installs need a
  Devanagari font available to Chromium. The Hindi copy has not been reviewed for typography or layout.
- **DNS rebinding.** Private-host checks run on the hostname as given. For strict SSRF protection, route
  outbound asset fetches through an egress proxy that blocks private ranges.
- **Attribution is last-click on contentId.** Conversions are reported by the merchant's order system. There is
  no automatic order matching.
- **Cost figures are compute estimates only.** Storage and bandwidth are not included.

---

## Project layout

```
src/
  index.js                 boot: API + queue + graceful shutdown
  container.js             wiring (every collaborator replaceable in tests)
  app.js                   HTTP routes and error mapping
  auth.js                  Bearer keys and merchant scoping
  validation.js            zod schemas for every request body
  engine/                  engine (business rules), worker (render pipeline), queue, job store,
                           webhooks, metrics, product mapping, ids
  render/                  ffmpeg, asset pipeline, remotion bundle cache, render child, process renderer
  storage/                 local and S3 adapters
  templates/               six templates + shared building blocks + registry
  remotion/                Remotion entry, Root, template discovery (bundle-only)
  cli/create-merchant.js   merchant and key creation
player/                    shoppable player (HTML, CSS, JS)
demo/                      end-to-end demo, placeholder media generator, Bandhani fixture
tests/                     node:test suites
docs/                      API reference, template guide
deploy/render.yaml         Render blueprint
Dockerfile, docker-compose.yml, .env.example
```

## Licence

Proprietary. Set `license` in `package.json` to your chosen terms before distributing.
