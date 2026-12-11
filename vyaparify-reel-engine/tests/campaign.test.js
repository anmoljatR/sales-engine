'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {buildCopy} = require('../src/campaign/copy');

const fixture = require(path.join(__dirname, '..', 'pilot', 'fixtures', 'red-chinon-saree.json'));

test('campaign copy uses product details instead of Bandhani-specific wording', () => {
  const copy = buildCopy({
    product: {
      ...fixture.product,
      priceLabel: '₹35,000',
      compareAtLabel: null,
    },
    facts: fixture.facts,
    brand: {businessName: fixture.businessName},
    headline: fixture.copy.headline,
    destinationUrl: fixture.product.checkoutUrl,
    playerUrl: 'https://shop.example.com/player',
  });

  assert.match(copy.instagram.caption, /Chinon silk/);
  assert.match(copy.instagram.caption, /₹35,000\./);
  assert.match(copy.instagram.hashtags, /#NidhiJainKumar/);
  assert.match(copy.instagram.hashtags, /#Saree/);
  assert.doesNotMatch(copy.instagram.caption + copy.blog.markdown + copy.instagram.hashtags, /Bandhani|rani pink/i);
  assert.match(copy.blog.markdown, /pre-draped/i);
  assert.match(copy.blog.markdown, /Dry clean only/);
  assert.match(copy.blog.markdown, /Ships pan-India/);
});
