# Flagship template library

Curated on 2026-12-14. Ten flagship templates are planned; five are active. Nothing is approved, published or deployed automatically.

## Active

| # | Code | Version | Internal id |
|---|---|---|---|
| 01 | L01 Luxury Fashion Editorial | 1.0 | `luxury-editorial` |
| 02 | F01 Cinematic Product Reveal v2 | 2.0 | `flagship-reveal-v2` |
| 03 | F02 Fashion Editorial | 1.0 | `fashion-editorial` |
| 04 | F04 Colour Symphony | 1.0 | `colour-symphony` |
| 05 | F01 Cinematic Product Reveal (Flagship) | 1.0 | `flagship-reveal` |

Added after approval: 06 Crafted to Perfection (F06, 1.0, `crafted-perfection`), 15 or 20 s.

The list and its order live in `LIBRARY` in `src/templates/library.js`.

## Planned (each waits for the user's visual references)

07 The Festive Edit, 08 The Lifestyle Edit, 09 Minimalist Perfection, 10 The Conversion Edit.

Process for each: study references, static keyframes from genuine merchant photos, stop for approval, animate, recompose for carousel, Pinterest, Facebook, WhatsApp and Story (no cropping of video frames), add to Campaign Studio, validate.

## Archived

- In `ARCHIVED` in `library.js`: `cinematic-reveal`, `product-craftsmanship`, `colour-collection`, `styling-lifestyle`, `three-reasons`, `direct-sales`.
- Never in the Studio library: `drop-countdown`, `editorial-lookbook`, `look-carousel`, `macro-fabric`, `sale-tag`.

Archived templates are hidden from `GET /v1/templates` and Campaign Studio, and refused for new Studio previews. Their folders stay in place, so existing campaigns, historical videos and requests by id still render.

## Static marketing formats

All six templates have their own design in `src/formats/themes/` (Instagram Post, Carousel, Story, Facebook Post, Pinterest Pin, WhatsApp, blog cover). `src/formats/adapt.jsx` decides which composition each platform gets. Generate and approve them per card in Campaign Studio; approving formats never releases a video. Reel, Facebook Reel, YouTube Short and shoppable video reuse the MP4. To preview outside Studio: `node pilot/render-formats.js <templateId>`.

## Rules

Original merchant photos only. No invented colours, reviews, discounts, launch claims or features. No strikethrough price until the merchant verifies the discount.

## Open merchant checks

1. Is Rs 6,500 a real discount on Rs 7,500, which is also the XL/XXL price?
2. Do the Rani Pink and Black photos show the actual garments? They share one pose and setting.
3. The listing references a second Rani Pink photo (product 321374) that the image host refuses with "Access Denied". Please re-upload it.
4. Close-up photos of the print and coin trim, a real logo and customer reviews are not available.

## Fonts

Bodoni Moda, Cormorant Garamond and Jost, bundled from Fontsource under the SIL Open Font License 1.1.
