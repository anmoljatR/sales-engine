# Luxury Fashion Editorial (`luxury-editorial`, L01)

1080 x 1920, 30 fps, 20 s, silent. Four pages: campaign opening, craft detail, full look, editorial closing.
Code: `src/templates/luxury-editorial/`. Approved keyframes: `pilot/design/luxury-editorial/keyframes/`.

## What a product needs

| Field | Pilot value |
|---|---|
| `images[0]` | Portrait on-model photograph, about 2:3 |
| `editorial.cutoutUrl` | Transparent PNG or WebP of that same photograph, checked by a person |
| `facts.openingLine` | Bandhani, reimagined. |
| `facts.craftHeadline` | Hand-block\|foil print. |
| `facts.detailCaption` | Coin-trim\|detailing. |
| `facts.craftLine` | Soft crepe. Printed by hand. |
| `facts.colourName` | Rani Pink |
| `facts.shortFeatures` | Soft crepe.\|Oversized fit.\|Full sleeves.\|S to XXL. |
| `facts.editionTitle` (optional) | The Bandhani Edit |
| `facts.xlShort`, `facts.dispatchShort` (optional) | Short forms of `xlPricing` and `dispatch` |
| `editorial.framing` (optional) | `detail` and `inset` crop positions in 1023 x 1537 photo coordinates |

`|` separates lines. Every line must be true of the product.

## Making a cutout

The engine does not create cutouts. Run `pilot/make-cutout.js` (instructions in the file), check hair and garment edges against a bright background, then set `editorial.cutoutUrl`.

## Limits

- Layout and default crops were art-directed for the Rani Pink photograph. Another photo needs a visual check: head position, hem and both detail crops.
- Longer text shrinks by character count. Check long names by eye.
- The cutout URL follows the normal asset rules: https, or a local path only when `ALLOW_LOCAL_ASSET_PATHS=true` (the local review runner sets this).
- Fonts: Bodoni Moda, Jost, Cormorant Garamond (SIL Open Font License 1.1, bundled from Fontsource).
