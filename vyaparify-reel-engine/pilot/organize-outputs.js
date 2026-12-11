'use strict';
// Copies the generated files into pilot/output/READY-TO-USE/ with names that say
// which platform and format each file is for. Originals stay where they are.
const fs = require('node:fs');
const path = require('node:path');

const OUT = path.join(__dirname, 'output');
const DEST = path.join(OUT, 'READY-TO-USE');
const MP4 = path.join(OUT, 'nidhi-jain-kumar', 'vpc_8_znuoIZaZOn.mp4');
const CAMP = path.join(OUT, 'nidhi-jain-kumar', 'campaigns', 'cmp_vQPlLcUMhCaNbYs-');
const PREV = path.join(OUT, 'previews');

const files = [
  ['01_instagram-reel_1080x1920.mp4', MP4, 'Instagram Reel (9:16 video, 15 s)'],
  ['02_instagram-carousel_slide-1-of-4_cover_1080x1350.png', path.join(CAMP, 'ast_3nQdn2jSWQdwQB-1.png'), 'Instagram Carousel, slide 1 of 4 (cover, 4:5)'],
  ['02_instagram-carousel_slide-2-of-4_detail_1080x1350.png', path.join(CAMP, 'ast_3nQdn2jSWQdwQB-2.png'), 'Instagram Carousel, slide 2 of 4 (detail, 4:5)'],
  ['02_instagram-carousel_slide-3-of-4_price_1080x1350.png', path.join(CAMP, 'ast_3nQdn2jSWQdwQB-3.png'), 'Instagram Carousel, slide 3 of 4 (price, 4:5)'],
  ['02_instagram-carousel_slide-4-of-4_cta_1080x1350.png', path.join(CAMP, 'ast_3nQdn2jSWQdwQB-4.png'), 'Instagram Carousel, slide 4 of 4 (call to action, 4:5)'],
  ['03_instagram-story_1080x1920.png', path.join(CAMP, 'ast_QLKG80HIVsJJnm-1.png'), 'Instagram Story (9:16 image)'],
  ['04_facebook-reel_1080x1920.mp4', MP4, 'Facebook Reel (same video as Instagram Reel)'],
  ['05_facebook-product-post_1080x1080.png', path.join(CAMP, 'ast_BcpETdjkyh4_5c-1.png'), 'Facebook Product Post (1:1 image)'],
  ['06_youtube-short_1080x1920.mp4', MP4, 'YouTube Short (same video as Instagram Reel)'],
  ['09_pinterest-pin_1000x1500.png', path.join(CAMP, 'ast_vech90VYWz2844-1.png'), 'Pinterest Pin (2:3 image)'],
  ['10_whatsapp-campaign_image_1080x1080.png', path.join(CAMP, 'ast_BcpETdjkyh4_5c-1.png'), 'WhatsApp Campaign image (same as Facebook Product Post)'],
  ['00_preview_cinematic-reveal_APPROVED.png', path.join(PREV, 'cinematic-reveal.png'), 'Approved template preview (Cinematic Reveal)'],
];

const notes = [
  ['07_shoppable-video', 'No file. Open http://127.0.0.1:4200/player/vpc_8_znuoIZaZOn (the shoppable player for the Reel).'],
  ['08_seo-shopping-blog', 'No file. Markdown text in the campaign record and in the .md export.'],
];

fs.rmSync(DEST, {recursive: true, force: true});
fs.mkdirSync(DEST, {recursive: true});
const rows = [];
for (const [name, src, purpose] of files) {
  if (!fs.existsSync(src)) throw new Error(`missing source: ${src}`);
  fs.copyFileSync(src, path.join(DEST, name));
  rows.push(`| ${name} | ${purpose} |`);
}
const index = [
  '# Ready-to-use files: Rani Pink Bandhani Shirt campaign',
  '',
  'Numbers match the campaign list. Files 04, 06 and 10 are copies of files used for more than one platform.',
  '',
  '| File | Platform and purpose |',
  '|---|---|',
  ...rows,
  ...notes.map(([n, t]) => `| ${n} | ${t} |`),
  '',
];
fs.writeFileSync(path.join(DEST, 'INDEX.md'), index.join('\n'));
console.log(`wrote ${files.length} files + INDEX.md to ${DEST}`);
