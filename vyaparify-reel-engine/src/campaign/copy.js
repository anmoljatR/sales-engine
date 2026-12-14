'use strict';

// Copy for every platform, built only from catalogue fields and the verified
// facts block (taken from the storefront product page). Nothing is claimed beyond
// those fields. `variant` rotates the hook wording; regenerating copy changes the
// variant and never touches media.
//
// This stands in for the Vyaparify AI content service, which is not connected here.

const HOOKS = [
  (p) => p.features[0] ? `${p.headline}: ${p.features[0]}.` : `Discover ${p.headline}.`,
  (p) => p.features[1] ? `${p.headline}, with ${p.features[1].toLowerCase()}.` : `${p.headline} by ${p.businessName}.`,
  (p) => p.description ? p.description.split(/[.!?]/)[0].trim() + '.' : `Explore ${p.headline}.`,
];

const CTA = ['Shop now', 'Explore the product', 'View product'];

function priceLine(product, facts) {
  const mrp = product.compareAtLabel ? ` (MRP ${product.compareAtLabel})` : '';
  const extra = facts && facts.xlPricing ? facts.xlPricing : '';
  return [`${product.priceLabel}${mrp}`, extra].filter(Boolean).join('. ') + '.';
}

function buildCopy({product, facts = {}, brand, headline, variant = 0, destinationUrl, playerUrl}) {
  const v = Math.abs(variant);
  const hook = HOOKS[v % HOOKS.length]({
    headline,
    businessName: brand.businessName,
    features: product.features || [],
    description: product.description || '',
  });
  const cta = CTA[v % CTA.length];
  const features = (product.features || []).slice(0, 3).join(' · ');
  const price = priceLine(product, facts);
  const sizes = facts.sizes ? `Sizes ${facts.sizes}.` : '';
  const dispatch = facts.dispatch ? `${facts.dispatch}.` : '';
  const hashtags = buildHashtags(brand.businessName, product.name);
  const link = destinationUrl;

  const caption = [hook, features, price, sizes, dispatch, `${cta}: ${link}`].filter(Boolean).join('\n');

  return {
    variant: v,
    tag: 'New arrival',
    headline,
    cta,
    hook,
    price,
    sizes,
    features,
    instagram: {caption, hashtags},
    facebook: {caption: `${hook}\n${features}\n${price}\n${cta}: ${link}`},
    youtube: {
      title: `${headline} | ${brand.businessName}`.slice(0, 95),
      description: `${product.name}\n${price}\n${sizes}\n${dispatch}\n${link}`,
    },
    pinterest: {
      title: `${headline} by ${brand.businessName}`.slice(0, 100),
      description: `${product.description}\n${price} ${sizes}\n${link}`,
    },
    whatsapp: {
      message: [`Hi! ${hook}`, price, sizes, `${cta}: ${link}`, facts.dispatch ? `${facts.dispatch}.` : null].filter(Boolean).join('\n'),
    },
    blog: {
      title: `${headline} by ${brand.businessName}`,
      markdown: blogMarkdown({headline, brand, product, facts, price, link, playerUrl, cta, hook}),
    },
  };
}

function buildHashtags(businessName, productName) {
  const toTag = (value) => value
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase())
    .join('');
  const words = (text) => text.split(/[^a-zA-Z0-9]+/)
    .filter((word) => word.length > 2 && !['and', 'for', 'the', 'with'].includes(word.toLowerCase()));
  // The product type is the last word before "for", "with" or "in"
  // ("... Saree with Blouse"). Long names must not lose it to the four-word limit.
  const type = words(productName.split(/\s+(?:for|with|in)\s+/i)[0]).slice(-1);
  const productTags = [...words(productName).slice(0, 4), ...type].map((word) => `#${toTag(word)}`);
  return [...new Set([`#${toTag(businessName)}`, ...productTags, '#IndianFashion', '#WomensFashion'])].join(' ');
}

// Long-form SEO article. Every statement comes from the product, the storefront
// facts, or the storefront FAQ wording. The shoppable products section links to
// the tracked product page and to the shoppable video player.
// Storefront related products: one per line, "name|price|url".
function relatedLines(text) {
  if (!text) return [];
  return text.split("\n").map((row) => row.split("|")).filter((p) => p.length === 3).map(([name, price, url]) => `- [${name}](${url}), ${price}`);
}

function blogMarkdown({headline, brand, product, facts, price, link, playerUrl, cta, hook}) {
  const features = (product.features || []).map((f) => `- ${f}`);
  const lines = [
    `# ${headline}`,
    '',
    `*${brand.businessName}${facts.studio ? ` · ${facts.studio}` : ''}*`,
    '',
    hook,
    '',
    product.description,
    '',
    '## Product details',
    '',
    ...features,
    '',
    '## Price and availability',
    '',
    `- Price: ${price}`,
    facts.sizes ? `- Sizes: ${facts.sizes}` : null,
    facts.xlPricing ? `- ${facts.xlPricing}` : null,
    facts.stockStatus ? `- Availability: ${facts.stockStatus}` : null,
    facts.care ? `- Care: ${facts.care}` : null,
    '',
    '## Ordering and delivery',
    '',
    facts.dispatch ? `- ${facts.dispatch}.` : null,
    facts.shipping ? `- ${facts.shipping}.` : null,
    '',
    '## Shop this look',
    '',
    `- **${headline}**: ${price} [${cta}](${link})`,
    playerUrl ? `- **Shoppable video**: watch the video with product cards and buy from the player: ${playerUrl}` : null,
    '',
    facts.about ? `## About ${brand.businessName}` : null,
    '',
    facts.about || null,
    '',
    '## More from the collection',
    '',
    ...relatedLines(facts.related),
    '',
    '## Frequently asked questions',
    '',
    `**How much is the ${headline}?**`,
    `${price}`,
    '',
    `**What sizes are available?**`,
    facts.sizes ? `${facts.sizes}.` : 'Check the product page for current size and fit information.',
    '',
    `**How long does delivery take?**`,
    facts.dispatch ? `${facts.dispatch}.` : 'Ask us for the current timeline.',
    '',
    `**What does shipping cost?**`,
    facts.shipping ? `${facts.shipping}.` : 'Contact the store for shipping cost details.',
    '',
    `**Where is it made?**`,
    facts.studio ? `At the ${facts.studio} studio of ${brand.businessName}.` : `See the product page for details from ${brand.businessName}.`,
    '',
    `[${cta}](${link})`,
  ];
  return lines.filter((l) => l !== null).join('\n');
}

module.exports = {buildCopy, HOOKS, CTA, blogMarkdown};
