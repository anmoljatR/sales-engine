'use strict';
// Builds the human-readable Markdown from the exported campaign JSON.
const fs = require('node:fs');
const path = require('node:path');

const dir = path.join(__dirname, 'output', 'campaign-export');
const id = process.argv[2];
const pkg = JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), 'utf8'));

const lines = [
  '# Campaign package: Rani Pink Bandhani Shirt',
  '',
  `Campaign: ${pkg.campaignId}`,
  `Items: ${pkg.items.length} approved, ${pkg.skipped.length} skipped`,
  '',
  pkg.note,
  '',
];

for (const item of pkg.items) {
  lines.push(`## ${item.label}`);
  lines.push(`- Format: ${item.format}`);
  lines.push(`- Media: ${item.media.length ? item.media.join(', ') : '(text only)'}`);
  lines.push(`- Product page: ${item.productUrl}`);
  lines.push(`- Tracked link: ${item.trackingUrl}`);
  lines.push(`- Content ID: ${item.contentId}`);
  if (item.hashtags) lines.push(`- Hashtags: ${item.hashtags}`);
  lines.push('', 'Copy:', '', '```text', item.copy, '```', '');
}

fs.writeFileSync(path.join(dir, `${id}.md`), lines.join('\n'));
console.log(`wrote ${path.join(dir, `${id}.md`)}`);
