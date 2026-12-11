# Reel Engine API

Base URL: `https://<host>` (set by `PUBLIC_BASE_URL`). All merchant endpoints live under `/v1` and take a
Bearer API key. All bodies are JSON. Timestamps are ISO 8601 UTC.

- [Authentication and access control](#authentication-and-access-control)
- [Video lifecycle](#video-lifecycle)
- [Endpoints](#endpoints)
  - [Templates](#templates)
  - [Product catalogue](#product-catalogue)
  - [Previews and approval](#previews-and-approval)
  - [Videos](#videos)
  - [Attribution](#attribution)
  - [Metrics](#metrics)
  - [Public endpoints](#public-endpoints)
- [Webhooks](#webhooks)
- [Errors](#errors)
- [Examples](#examples)

---

## Authentication and access control

Send the merchant key on every `/v1` request:

```http
Authorization: Bearer vpy_live_...
```

`X-API-Key: <key>` is also accepted. A key belongs to one merchant. Requests that name a different `merchantId`
return `403`. Resources owned by another merchant return `404` (the existence of other merchants' resources is not
revealed).

Keys are created with `npm run merchant:create` and shown once. Only their SHA-256 hash is stored.

---

## Video lifecycle

```
queued ──► preparing ──► rendering ──► uploading ──► completed
   ▲            │             │             │
   │            └─────────────┴─────────────┴──► (transient error, attempts left) ──► queued (retry with backoff)
   │                                                                                      │
   └──────────────────────────────────────────────────────────────────────────────────────┘
                                             (permanent error or attempts exhausted) ──► failed
queued ──► cancelled   (POST /v1/videos/:id/cancel, only while queued)
```

| Status      | Meaning                                                                 |
|-------------|-------------------------------------------------------------------------|
| `queued`    | Accepted. Waiting for a render slot, or waiting for a retry (`nextAttemptAt`). |
| `preparing` | Downloading and normalising product photos, clips, logo and audio.      |
| `rendering` | Remotion is rendering frames in a child process. `progress` is 0 to 1.  |
| `uploading` | Writing the MP4 to storage.                                             |
| `completed` | `outputUrl` and `metrics` are set. Webhook `video.completed` sent.      |
| `failed`    | `error` is set. Webhook `video.failed` sent.                            |
| `cancelled` | Cancelled before rendering started.                                     |

Preview lifecycle: `queued` → `completed` (still image ready) → `approved` (merchant approval).

---

## Endpoints

### Templates

#### `GET /v1/templates`

Lists the templates available to this deployment.

```json
{
  "data": [
    {
      "id": "cinematic-reveal",
      "name": "Cinematic Reveal",
      "description": "Slow push-in hero shot, word-by-word title reveal, macro detail pan and a price end card.",
      "durations": [10, 15, 20, 30],
      "objectives": ["awareness", "conversion", "launch"],
      "mediaRequirements": {"minImages": 2, "maxImages": 6, "videosAllowed": true}
    }
  ]
}
```

#### `GET /v1/templates/:id`

Returns one template in the same shape.

Shipped templates: `cinematic-reveal`, `editorial-lookbook`, `macro-fabric`, `look-carousel`, `drop-countdown`, `sale-tag`.

---

### Product catalogue

Products are stored per merchant. A video can reference a catalogue product by `productId`, or send the full
product inline (which also upserts it).

#### `PUT /v1/products/:productId`

Creates or replaces a product. The body is the product without `productId` (taken from the path).

| Field            | Type      | Rules                                                                 |
|------------------|-----------|-----------------------------------------------------------------------|
| `name`           | string    | 1 to 120 chars                                                        |
| `description`    | string    | up to 600 chars                                                       |
| `features`       | string[]  | up to 6 items, each up to 120 chars                                   |
| `price`          | number    | ≥ 0, in major units (e.g. 2499 for ₹2,499)                            |
| `compareAtPrice` | number    | optional, ≥ 0, shown struck through                                   |
| `currency`       | string    | ISO 4217, default `INR`                                               |
| `checkoutUrl`    | string    | `https://` URL of the merchant's checkout for this product            |
| `variants`       | object[]  | up to 20: `{id, label, sku?, available?, price?}`                     |
| `images`         | object[]  | 1 to 8: `{url, role?}`, `role` is `hero`, `detail`, `look` or `texture` |
| `videos`         | object[]  | up to 3: `{url}`, short vertical clips (optional)                     |

Response `200`: the stored product.

#### `GET /v1/products/:productId`

Returns the stored product.

#### `GET /v1/products/:productId/videos`

Lists videos made for this product, newest first (product-to-video mapping).

---

### Previews and approval

Generate a still of a template with the real product data, approve it, then render the full video. When the
deployment sets `REQUIRE_APPROVED_PREVIEW=true`, renders without an approved preview are refused.

Approval is bound to the exact request. The full video must repeat the same template, duration, objective,
language, copy, music, voice-over and catalogue product. Any change returns `409 PREVIEW_MISMATCH`.

#### `POST /v1/previews`

Body: the same fields as `POST /v1/videos`, except `previewId` and `callbackUrl`. Returns `202`.

```json
{"id": "prv_...", "status": "queued", "templateId": "sale-tag", "durationSeconds": 15, "imageUrl": null, "fingerprint": "..."}
```

Poll `GET /v1/previews/:id` until `status` is `completed` and `imageUrl` is set.

#### `GET /v1/previews/:id`

Returns the preview. `imageUrl` is a PNG frame (about 45% into the video).

#### `POST /v1/previews/:id/approve`

Approves a completed preview. Returns `409 PREVIEW_NOT_READY` if it is not completed yet.

---

### Videos

#### `POST /v1/videos`

Queues a render. Returns `202` with `Location: /v1/videos/{id}`.

Optional header `Idempotency-Key: <string>`: a repeated key for the same merchant returns the original video with
`200` and `replayed: true`, so retries never render twice.

Request body:

| Field             | Type     | Required | Notes                                                                          |
|-------------------|----------|----------|--------------------------------------------------------------------------------|
| `merchantId`      | string   | yes      | Must match the API key                                                         |
| `businessName`    | string   | yes      | Shown in the brand badge (≤ 80 chars)                                          |
| `brand.colors.primary` | hex | yes      | `#rrggbb`. Optional: `secondary`, `accent`, `text`                              |
| `brand.logoUrl`   | string   | no       | `https://` URL to PNG, JPG, WebP or SVG                                        |
| `productId`       | string   | yes      | Catalogue id                                                                   |
| `product`         | object   | no       | Inline product (same fields as `PUT /v1/products/:id` plus `productId`)        |
| `templateId`      | string   | yes      | See `GET /v1/templates`                                                        |
| `durationSeconds` | 10\|15\|20\|30 | no | Default 15. Must be one of the template's `durations`                     |
| `objective`       | enum     | no       | `awareness`, `conversion`, `launch`, `sale`. Default `conversion`              |
| `language`        | enum     | no       | `en` or `hi`. Default `en` (Devanagari needs the bundled Noto font)            |
| `copy`            | object   | no       | Overrides: `headline` (≤ 60), `subheadline` (≤ 120), `cta` (≤ 30)            |
| `voiceOver`       | object   | no       | `{url}`: a pre-recorded narration track (MP3, M4A, AAC, WAV or OGG)            |
| `music`           | object   | no       | `{url, licenseId}`. Both required. `licenseId` is your licence record reference |
| `previewId`       | string   | no       | An approved preview whose request matches this one                             |
| `callbackUrl`     | string   | no       | `https://` URL for webhooks                                                    |

Response (`202`):

```json
{
  "id": "vid_...",
  "status": "queued",
  "contentId": "vpc_...",
  "playerUrl": "https://reels.example.com/player/vpc_...",
  "outputUrl": null,
  "progress": 0,
  "attempts": 0,
  "metrics": null,
  "error": null,
  "replayed": false
}
```

`contentId` is the unique sales-attribution id. It is appended to every checkout link as `vpc`.

#### `GET /v1/videos/:id`

Returns the video. When `status` is `completed`:

```json
{
  "id": "vid_...",
  "status": "completed",
  "contentId": "vpc_...",
  "outputUrl": "https://cdn.example.com/nidhi-jain-kumar/vpc_....mp4",
  "playerUrl": "https://reels.example.com/player/vpc_...",
  "durationSeconds": 15,
  "metrics": {
    "queueWaitMs": 120,
    "prepareMs": 2400,
    "renderMs": 48000,
    "uploadMs": 900,
    "totalMs": 52000,
    "outputBytes": 8421337,
    "verifiedDurationSec": 15,
    "estimatedComputeCostUsd": 0.0255,
    "attempts": 1
  },
  "completedAt": "2026-12-10T10:21:44.000Z"
}
```

`lastError` shows the most recent transient failure, even after a successful retry.

#### `GET /v1/videos?status=&productId=&limit=`

Lists the merchant's videos, newest first. `limit` is up to 200 (default 50).

#### `POST /v1/videos/:id/cancel`

Cancels a video that is still `queued`. Returns `409 NOT_CANCELLABLE` otherwise.

---

### Attribution

Every shoppable link carries `vpc` (contentId), `vpv` (variant id) and UTM parameters. Merchant query parameters are
kept as they are. Clicks are counted by the engine; conversions are reported by the merchant's checkout or order
system.

#### `POST /v1/attribution/conversions`

```json
{"contentId": "vpc_...", "orderId": "ORD-1001", "amount": 2499, "currency": "INR"}
```

Returns `201` for a new conversion and `200` with `"duplicate": true` for a repeated `orderId`.

#### `GET /v1/videos/:id/attribution`

```json
{"contentId": "vpc_...", "clicks": 412, "conversions": 17, "revenue": 42483, "currency": "INR", "conversionRate": 0.0413}
```

---

### Metrics

#### `GET /v1/metrics`

Aggregates the merchant's videos for cost and time monitoring.

```json
{
  "total": 40, "completed": 37, "failed": 1, "successRate": 0.9737,
  "byStatus": {"completed": 37, "failed": 1, "queued": 2},
  "render": {"samples": 37, "avgMs": 46210, "p95Ms": 71002},
  "endToEnd": {"samples": 37, "avgMs": 49880, "p95Ms": 78311},
  "cost": {"estimatedComputeUsd": 0.7913, "avgPerCompletedVideoUsd": 0.0214},
  "outputBytes": 311200000
}
```

Compute cost is `renderSeconds × COST_COMPUTE_PER_SECOND_USD`. Storage and bandwidth are not included.

---

### Public endpoints

No authentication. Identifiers are unguessable (`vpc_…` with 72 bits of randomness).

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/healthz` | Liveness |
| GET | `/player/:contentId` | Shoppable video page. Embed in an iframe or open directly |
| GET | `/v1/public/videos/:contentId/manifest` | Player data: video URL, product cards, cue windows. `404` until completed |
| GET | `/r/:contentId/:productId?variant=m` | Records a click and redirects `302` to the attributed checkout. `409` for sold-out variants |
| GET | `/files/...` | Local storage only (`STORAGE_DRIVER=local`) |

#### Manifest example

```json
{
  "contentId": "vpc_...",
  "videoUrl": "https://...mp4",
  "durationSeconds": 15,
  "aspectRatio": "9:16",
  "brand": {"businessName": "Nidhi Jain Kumar", "logoUrl": "https://..."},
  "cards": [{
    "productId": "bandhani-shirt-01",
    "name": "Bandhani Shirt — Indigo Sunset",
    "description": "...",
    "priceLabel": "₹2,499",
    "compareAtLabel": "₹3,199",
    "image": "https://...",
    "variants": [{"id": "s", "label": "S", "available": true}, {"id": "m", "label": "M", "available": true}],
    "buyUrl": "https://reels.example.com/r/vpc_.../bandhani-shirt-01"
  }],
  "cues": [{"cardIndex": 0, "startSec": 3.75, "endSec": 13.5}]
}
```

The player appends `?variant=<id>` to `buyUrl`. Browser events dispatched on `window`: `vyaparify:impression` and
`vyaparify:buy-click`.

#### Embedding

```html
<iframe src="https://reels.example.com/player/vpc_..." width="360" height="640" style="border:0"
        allow="autoplay; fullscreen" title="Shop the look"></iframe>
```

---

## Webhooks

Set `callbackUrl` on a video. The engine POSTs JSON events to it.

| Event | When |
|-------|------|
| `video.rendering` | Rendering has started |
| `video.completed` | MP4 is in storage. `data.outputUrl` and `data.metrics` are set |
| `video.failed` | Attempts are exhausted or the error is permanent. `data.error` is set |

Headers:

```
Content-Type: application/json
X-Vyaparify-Event: video.completed
X-Vyaparify-Signature: t=1765362104,v1=<hex HMAC-SHA256>
```

Body:

```json
{
  "id": "evt_...",
  "type": "video.completed",
  "created": "2026-12-10T10:21:44.000Z",
  "data": {"id": "vid_...", "contentId": "vpc_...", "merchantId": "nidhi-jain-kumar", "templateId": "cinematic-reveal",
           "productId": "bandhani-shirt-01", "status": "completed", "outputUrl": "https://...", "error": null, "metrics": {}}
}
```

**Verify the signature.** The signed string is `"<t>.<raw body>"`, HMAC-SHA256 with your webhook secret (shown once
when the merchant is created). Reject timestamps more than 5 minutes old.

```js
const {verifySignature} = require('./src/engine/webhooks'); // or copy the function
const ok = verifySignature(process.env.VYAPARIFY_WEBHOOK_SECRET, req.get('X-Vyaparify-Signature'), rawBody);
```

Delivery: a non-2xx response or a network error is retried with exponential backoff
(`WEBHOOK_MAX_ATTEMPTS`, default 5). A `4xx` other than `408` or `429` is final. Each delivery is recorded in
`webhookDeliveries` on the video.

Callback URLs must be `https://` (unless `ALLOW_HTTP_CALLBACKS=true`) and must not point at private addresses.

---

## Errors

All errors use one shape:

```json
{"error": {"code": "DURATION_NOT_SUPPORTED", "message": "look-carousel supports 15, 20, 30 seconds.", "details": {"allowed": [15, 20, 30]}}}
```

Validation errors (`VALIDATION_ERROR`) include `details: [{path, message}]`.

| HTTP | Code | Meaning |
|------|------|---------|
| 400 | `VALIDATION_ERROR` | Body failed validation. See `details` |
| 400 | `INVALID_JSON` | Body is not valid JSON |
| 401 | `UNAUTHENTICATED` | Missing or unknown key |
| 403 | `FORBIDDEN` | Key cannot act for the `merchantId` in the body |
| 403 | `MERCHANT_DISABLED` | Merchant is suspended |
| 404 | `NOT_FOUND` | Route or resource not found (also used for other merchants' resources) |
| 404 | `TEMPLATE_NOT_FOUND` | Unknown `templateId` |
| 404 | `PRODUCT_NOT_FOUND` | Product is not in the catalogue and was not sent inline |
| 404 | `PREVIEW_NOT_FOUND` | Unknown preview, or it belongs to another merchant |
| 404 | `VIDEO_NOT_READY` | Manifest requested before the video completed |
| 404 | `CONTENT_NOT_FOUND` | Unknown `contentId` (redirect or conversion) |
| 404 | `VARIANT_NOT_FOUND` | Unknown variant on a redirect |
| 409 | `PREVIEW_NOT_APPROVED` | Preview exists but has not been approved |
| 409 | `PREVIEW_NOT_READY` | Preview is still rendering |
| 409 | `PREVIEW_MISMATCH` | Request differs from the approved preview |
| 409 | `NOT_CANCELLABLE` | Video is no longer `queued` |
| 409 | `VARIANT_UNAVAILABLE` | Variant is sold out |
| 409 | `MERCHANT_EXISTS` | Merchant id is taken (CLI only) |
| 422 | `DURATION_NOT_SUPPORTED` | Template does not offer that duration |
| 422 | `OBJECTIVE_NOT_SUPPORTED` | Template does not support that objective |
| 422 | `INSUFFICIENT_MEDIA` | Fewer product photos than the template needs |
| 422 | `PRODUCT_ID_MISMATCH` | `product.productId` differs from `productId` |
| 422 | `PREVIEW_REQUIRED` | `REQUIRE_APPROVED_PREVIEW` is on and no `previewId` was sent |
| 422 | `CALLBACK_URL_INSECURE` | `callbackUrl` is not https |
| 422 | `CALLBACK_URL_BLOCKED` | `callbackUrl` points at a private address |
| 500 | `INTERNAL` | Unexpected error. Check logs |

Render failures are recorded on the video, not returned by the API: `error.code` is one of:

| Code | Retried? | Meaning |
|------|----------|---------|
| `ASSET_DOWNLOAD_FAILED` | yes | Network error or 5xx from the asset host |
| `ASSET_FETCH_FAILED` | no | Asset returned 4xx (missing or forbidden) |
| `ASSET_HOST_BLOCKED` | no | Asset host is private or loopback |
| `ASSET_TOO_LARGE` / `ASSET_EMPTY` | no | Size limits (images 25 MB, clips 200 MB, audio 30 MB) |
| `ASSET_FORMAT_UNSUPPORTED` | no | Logo or audio extension not allowed |
| `MEDIA_DECODE_FAILED` | no | FFmpeg could not read the file |
| `RENDER_FAILED` | yes | Chromium or Remotion error |
| `RENDER_TIMEOUT` / `RENDER_PROCESS_CRASH` | yes | Render exceeded its time, or the child process died |
| `DURATION_MISMATCH` | yes | Output length differs from `durationSeconds` by more than 0.25 s |

---

## Examples

### curl: create a video from a preview

```bash
KEY=vpy_live_...
API=https://reels.example.com

# 1. Preview
PREVIEW=$(curl -s -X POST $API/v1/previews -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  -d '{"merchantId":"nidhi-jain-kumar","businessName":"Nidhi Jain Kumar","brand":{"colors":{"primary":"#1d3557"}},
       "productId":"bandhani-shirt-01","templateId":"sale-tag","durationSeconds":15,"objective":"sale"}')
PREVIEW_ID=$(echo "$PREVIEW" | node -pe 'JSON.parse(require("fs").readFileSync(0)).id')

# 2. Wait, then approve
curl -s -X POST $API/v1/previews/$PREVIEW_ID/approve -H "Authorization: Bearer $KEY"

# 3. Render (same request, plus previewId and callbackUrl)
curl -s -X POST $API/v1/videos -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  -H "Idempotency-Key: order-run-2026-12-10-01" \
  -d '{"merchantId":"nidhi-jain-kumar","businessName":"Nidhi Jain Kumar","brand":{"colors":{"primary":"#1d3557"}},
       "productId":"bandhani-shirt-01","templateId":"sale-tag","durationSeconds":15,"objective":"sale",
       "previewId":"'$PREVIEW_ID'","callbackUrl":"https://hooks.example.com/vyaparify"}'
```

### Node.js: poll for completion

```js
async function waitForVideo(api, key, id) {
  for (;;) {
    const v = await (await fetch(`${api}/v1/videos/${id}`, {headers: {Authorization: `Bearer ${key}`}})).json();
    if (v.status === 'completed' || v.status === 'failed') return v;
    await new Promise((r) => setTimeout(r, 2000));
  }
}
```

### Express: receive webhooks

```js
app.post('/vyaparify/hook', express.raw({type: 'application/json'}), (req, res) => {
  if (!verifySignature(process.env.VYAPARIFY_WEBHOOK_SECRET, req.get('X-Vyaparify-Signature'), req.body.toString('utf8'))) {
    return res.status(401).end();
  }
  const event = JSON.parse(req.body.toString('utf8'));
  // Idempotent handling: key on event.id or data.id
  res.status(200).end();
});
```
