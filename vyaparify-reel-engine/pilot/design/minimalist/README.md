# F09 — Minimalist Perfection

Phase 1 approved by the user on 2026-12-15. Approved PNG hashes are recorded in approval.json. Preserve these compositions. The F09 runtime template and format theme are implemented. Full campaign approval and final lock remain pending.

Open `review.html` locally, or `/campaign-designs/minimalist/` in the existing Campaign Studio server. The Studio template view links to the review.

Render: `node pilot/design/minimalist/render.js [campaign.json] [asset-directory] [output-directory]`. Four 1080 × 1920 PNGs are generated with the existing Remotion renderer. No video or prior template is rendered.

`campaign.json` supplies merchant, copy, price, CTA, palette, photo paths, optional cutout, dimensions and per-panel crop positions. Relative images resolve against the supplied asset directory; HTTPS images are supported. Without a cutout, the original photograph is contained in the figure area. Use genuine isolated product photos for standalone products. Headline and product-name type sizes adapt to text length; art-directed line arrays and crop coordinates remain configurable. New imagery needs visual review, particularly long copy and extreme image proportions.

The pilot reuses the original hero and existing cutout read-only. No recolouring, generated imagery or new background removal. Product facts were checked against the catalogue and live listing on 2026-12-15. The source URL and original photo URL are recorded in `campaign.json`. References are presented only for comparison, never embedded in campaign exports.

Phase 2 and 3 were authorized after static approval. The 15-second silent MP4 and 11 campaign asset groups are rendered in pilot/output/f09. The settled video compositions are pixel-identical to all four approved PNGs. Campaign approval is checkpoint two; do not lock F09 until it is received.

Render F09 only: node pilot/render-f09.cjs. Package captions, article, music notes and review: node pilot/package-f09.cjs. The shared format engine renders all required aspect ratios. Runtime configuration lives in product.facts.minimalistConfig (JSON string) and the existing catalogue fields; source code changes are unnecessary for a new merchant.

Live review: /files/f09/campaign.html. The running older server cannot load new backend modules until restarted. Windows denied permission to stop its process. The Studio frontend therefore loads a read-only completed F09 review record from /files/f09/studio-preview.json when the API lacks F09. After the existing server is stopped, run node pilot/import-f09.cjs, then node pilot/serve-review.cjs. The importer refuses to run alongside the live server, saves a database backup, and verifies all previous previews and jobs are unchanged. The server launcher starts the existing app on port 4300 without automatic preview generation.

Music notes are sourced on 2026-12-15; platform account availability and precise timestamp sections remain unverified. No dedicated music recommendation engine was found, and none was added.
