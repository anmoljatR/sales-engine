# Writing templates

A template is a folder under `src/templates/` with two files. The engine discovers it at startup and at bundle time.
No core file needs to change.

```
src/templates/my-template/
├── manifest.js   # Node-side metadata: id, durations, objectives, media rules, default props
└── Scene.jsx     # Remotion component that draws the video
```

Rules enforced by `src/templates/registry.js` (checked when the API boots):

- The folder name is the template `id`. It must be lowercase kebab-case and unique.
- `durations` is a non-empty subset of `[10, 15, 20, 30]`.
- `mediaRequirements.minImages` is an integer. `maxImages` and `videosAllowed` are optional.
- `defaultProps` is an object, used by Remotion Studio.
- Optional `buildCues(durationSeconds, productCount)` returns shoppable cue windows. The default is one product card
  from 25% to 90% of the video.

Tests in `tests/core.test.js` check every template folder against this contract.

---

## 1. `manifest.js`

```js
'use strict';

const {defaultProps} = require('../shared/defaults');

module.exports = {
  id: 'my-template',
  name: 'My Template',
  description: 'One line for merchants.',
  durations: [10, 15, 20, 30],
  objectives: ['conversion', 'sale'],          // which objectives the template supports
  mediaRequirements: {minImages: 2, maxImages: 6, videosAllowed: false},
  defaultProps: defaultProps(),
  // buildCues: (durationSeconds, productCount) => [{productIndex: 0, startSec: 3, endSec: 12}],
};
```

## 2. `Scene.jsx`

The component receives the validated render props as `props`. Duration is set by the engine from
`durationSeconds`, so the component reads `useVideoConfig().durationInFrames`.

```jsx
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {slide} from '@remotion/transitions/slide';
import {MediaLayer} from '../shared/MediaLayer';
import {AnimatedTitle} from '../shared/AnimatedTitle';
import {PriceTag} from '../shared/PriceTag';
import {CtaButton} from '../shared/CtaButton';
import {SafeArea} from '../shared/SafeArea';
import {AudioLayer} from '../shared/AudioLayer';
import {Reel} from '../shared/Reel';
import {planScenes} from '../shared/timing';
import {imageAt} from '../shared/media';
import {themeFor} from '../shared/theme';
import {resolveCopy} from '../shared/copy';

export default function MyTemplate(props) {
  const {brand, product, media, music, voiceOver} = props;
  const {durationInFrames, fps} = useVideoConfig();
  const theme = themeFor(brand.colors);
  const copy = resolveCopy(props);

  // Split the timeline by weight. Transitions overlap, and planScenes accounts for that.
  const plan = planScenes(durationInFrames, [
    {key: 'hero', weight: 0.6},
    {key: 'close', weight: 0.4},
  ]);
  const f = Object.fromEntries(plan.map((s) => [s.key, s.frames]));

  const scenes = [
    {
      key: 'hero',
      frames: f.hero,
      transition: () => slide({direction: 'from-right'}), // transition INTO the next scene
      content: (
        <AbsoluteFill>
          <MediaLayer src={imageAt(media.images, 0)} durationInFrames={f.hero} zoomFrom={1} zoomTo={1.15} />
          <SafeArea justify="flex-end">
            <AnimatedTitle text={copy.headline} />
          </SafeArea>
        </AbsoluteFill>
      ),
    },
    {
      key: 'close',
      frames: f.close,
      content: (
        <AbsoluteFill style={{background: theme.primary}}>
          <SafeArea justify="center" align="center">
            <PriceTag priceLabel={product.priceLabel} compareAtLabel={product.compareAtLabel} />
            <CtaButton label={copy.cta} background={theme.accent} color={theme.onAccent} />
          </SafeArea>
        </AbsoluteFill>
      ),
    },
  ];

  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Reel scenes={scenes} />
      <AudioLayer music={music} voiceOver={voiceOver} />
    </AbsoluteFill>
  );
}
```

### Props available to every template

| Prop | Shape | Notes |
|------|-------|-------|
| `durationSeconds` | `10 \| 15 \| 20 \| 30` | Already reflected in `durationInFrames` |
| `contentId` | string | Unique per render. Do not display |
| `language` | `en \| hi` | Use for on-screen text |
| `objective` | string | `awareness`, `conversion`, `launch`, `sale` |
| `brand` | `{businessName, logoUrl, colors}` | `colors` has `primary`, `secondary`, `accent`, `text` as given |
| `product` | `{name, description, features[], priceLabel, compareAtLabel, currency, variants[], checkoutUrl}` | Prices are already formatted (`₹2,499`) |
| `media` | `{images: [{url, role}], videos: [{url}]}` | URLs point at prepared, normalised files (1080×1920 for clips) |
| `copy` | `{headline?, subheadline?, cta?}` | Merchant overrides. Use `resolveCopy(props)` to get defaults |
| `music` | `{url, licenseId} \| null` | Use `AudioLayer`. Do not add other music |
| `voiceOver` | `{url} \| null` | Use `AudioLayer` |

Do not read `merchantId`, `checkoutUrl` query strings or `renderToken`. These are not for display.

---

## 3. Shared building blocks (`src/templates/shared/`)

| Module | What it gives you |
|--------|-------------------|
| `MediaLayer` | Full-bleed photo or clip with a push-in (`zoomFrom`→`zoomTo`) and pan (`panX`, `panY`). No colour filters, so product colours stay accurate |
| `AnimatedTitle` | Character-level spring reveal. Wraps inside the safe area. Props: `text`, `delay`, `stagger`, `fontSize`, `fontFamily`, `color`, `align` |
| `PriceTag` | Price pill with optional struck-through compare price. Spring entrance at `appearAt` |
| `CtaButton` | Purchase button with a gentle pulse. Set `pulse={false}` to disable |
| `BrandBadge` | Logo and business name, placed inside the top safe area |
| `SafeArea` | Container with the Reels and Shorts overlay margins (top 260px, bottom 440px, sides 80px) |
| `Vignette` | Edge darkening and a bottom gradient for legible text. Leaves the centre of the photo alone |
| `AudioLayer` | Background music with fades (licensed track only) and optional voice-over |
| `Reel` | Joins `scenes` with real cross-transitions. Each scene: `{key, frames, content, transition?}` |
| `planScenes` | Splits `durationInFrames` by weight, including transition overlap. Throws if a scene is too short |
| `themeFor` | Brand colours plus automatic readable text colours (`onPrimary`, `onAccent`, `onSecondary`) |
| `resolveCopy` | Headline, sub-headline, CTA and tag by objective and language. Merchant overrides win |
| `imageAt`, `videoAt` | Pick the n-th asset with wrap-around, or `null`. Always handle `null` |

Transitions come from `@remotion/transitions`: `fade`, `slide`, `wipe`, `clockWipe` (from `…/clock-wipe`), `flip`.

---

## 4. Design guidance

- **Vertical 1080×1920 at 30 fps.** Design for a phone held upright.
- **Keep text in the safe area.** Use `SafeArea`. Platform overlays cover the top and bottom bands.
- **Do not alter the product.** No colour grading or heavy filters on product photos. Use overlays only at the
  frame edges or behind text.
- **Animate with the frame, not with time.** Use `useCurrentFrame()` and `spring()`/`interpolate()`. A hook inside a
  helper component reads the local scene frame. A hook called in the parent reads the global frame, which is wrong.
- **Handle missing media.** A merchant may send one photo. Fall back with `imageAt(images, i) || imageAt(images, 0)`
  and render a plate colour when there is no image at all.
- **Use the duration.** Scenes come from `planScenes`, so the same template works at 10, 15, 20 and 30 seconds.
  Test the shortest and longest durations.
- **Mind scene minimums.** A scene must be longer than the transition (15 frames by default). At 10 seconds, avoid
  more than about five short scenes.

---

## 5. Test and preview a template

```bash
npm test                 # manifest contract, timeline maths, validation
npm run studio           # Remotion Studio: pick the template's composition and scrub through it
```

Generate a real still through the API with `POST /v1/previews` (see [docs/API.md](API.md)), or run the demo, which
previews all six templates: `npm run demo`.

Checklist before adding a template:

- [ ] `manifest.js` `id` equals the folder name
- [ ] Every entry in `durations` is 10, 15, 20 or 30
- [ ] The Scene renders at the shortest and longest durations with no overlapping text
- [ ] Text stays in `SafeArea` and reads at phone size
- [ ] Product photos appear with unchanged colours
- [ ] The template works with 1 product photo, with 4+, and without a clip
- [ ] `npm test` passes
