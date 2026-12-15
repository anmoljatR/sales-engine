'use strict';

// The curated, merchant-facing library, in display order.
const LIBRARY = [{
  code:'F09', id:'minimalist-perfection', name:'Minimalist Perfection', version:'1.0',
  assessment:'Static designs approved on 2026-12-15. Complete campaign awaiting approval.',campaignCopy:true,
  objective:'Make genuine products stand out through precise typography and modular photography',
  mandatory:['One genuine product or model photograph','Verified name, price, product features and purchase URL'],
  optional:['Checked cutout','Palette, crop positions and copy configured through minimalistConfig'],
  merchantChecks:['Review the genuine photograph and price qualifiers.'],
  story:'Less noise. More style. ? considered details ? distinct by design ? purchase'
}, {
  code: 'L01',
  version: '1.0',
  assessment: 'Accepted as a creative benchmark on 2026-12-14. Each rendered preview still needs its own approval.',
  merchantChecks: ['Check the cutout edges around hair and hem.', 'Confirm the photo shows the actual garment.', 'Confirm the plain backgrounds behind the model are acceptable.'],
  id: 'luxury-editorial',
  name: 'Luxury Fashion Editorial',
  objective: 'Present one piece like a fashion magazine campaign',
  mandatory: ['A portrait on-model photograph (about 2:3)', 'A checked transparent cutout of that photograph', 'Editorial copy: opening line, craft headline, detail caption, craft line, colour name and short features', 'Price and destination URL'],
  optional: ['Edition title', 'Short size-pricing and dispatch notes', 'Detail crop positions'],
  story: 'Campaign opening \u2192 craft detail \u2192 full look \u2192 editorial closing'
}, {
  code: 'F01',
  version: '2.0',
  assessment: 'Accepted as a creative benchmark on 2026-12-14. Each rendered preview still needs its own approval.',
  merchantChecks: ['Confirm the hero photo shows the actual garment.'],
  id: 'flagship-reveal-v2',
  name: 'Cinematic Product Reveal v2',
  objective: 'Make the hero product desirable, then shoppable',
  mandatory: ['One genuine high-resolution product photograph', 'Product name, price, destination URL and at least two verified features'],
  optional: ['Verified dispatch and size-pricing notes', 'Studio location'],
  story: 'Bandhani, reimagined → full look → purchase card'
}, {
  code: 'F02',
  version: '1.0',
  assessment: 'Accepted as a creative benchmark on 2026-12-14. Each rendered preview still needs its own approval.',
  merchantChecks: ['Confirm the hero photo shows the actual garment.', 'Approve the quoted line from your product page.'],
  id: 'fashion-editorial',
  name: 'Fashion Editorial',
  objective: 'Position the brand like a magazine feature',
  mandatory: ['One genuine on-model photograph', 'Product description, price and destination URL'],
  optional: ['Merchant quote', 'Styling note', 'Studio location'],
  story: 'Cover → spread → pull quote → shop the story'
}, {
  code: 'F04',
  version: '1.0',
  assessment: 'Accepted as a creative benchmark on 2026-12-14. Each rendered preview still needs its own approval.',
  merchantChecks: ['Black and Rani Pink photos share one pose and setting: confirm neither is a digital recolour.'],
  id: 'colour-symphony',
  name: 'Colour Symphony',
  objective: 'Sell the range: help the buyer pick a colour',
  mandatory: ['At least two related products, each with its own photo, name, price and URL'],
  optional: ['Up to four related products'],
  story: 'Colour slats → one beat per product → line-up and CTA'
}, {
  code: 'F01',
  version: '1.0',
  assessment: 'Accepted as a creative benchmark on 2026-12-14. Each rendered preview still needs its own approval.',
  merchantChecks: ['Confirm the hero photo shows the actual garment.'],
  id: 'flagship-reveal',
  name: 'Cinematic Product Reveal (Flagship)',
  objective: 'Make the hero product desirable, then shoppable',
  mandatory: ['One genuine high-resolution product photograph', 'Product name, price, destination URL and at least two verified features'],
  optional: ['Verified dispatch and size-pricing notes', 'Merchant-supplied headline and CTA'],
  story: 'Detail macro → full look → arch frame → price and CTA'
}, {
  code: 'F06',
  version: '1.0',
  assessment: 'Keyframes approved on 2026-12-14. Video awaiting your review.',
  merchantChecks: ['Check the cutout edges around hair and hem.', 'Check detail sharpness on a phone: crops are enlarged up to 2.35 times.', 'Confirm the photo shows the actual garment.'],
  id: 'crafted-perfection',
  name: 'Crafted to Perfection',
  objective: 'Sell the piece through its real details',
  mandatory: ['A portrait on-model photograph (about 2:3) with visible detail', 'A checked transparent cutout of that photograph', 'Verified copy for the four pages', 'Price and destination URL'],
  optional: ['Sharper close-up photographs (not yet used)', 'Crop positions', 'Short name, size-pricing and dispatch notes'],
  story: 'The details \u2192 the print \u2192 the finishing \u2192 the complete creation'
}, {
  code: 'F07',
  version: '1.0',
  assessment: 'Keyframes approved on 2026-12-14. Video and formats awaiting your review.',
  merchantChecks: ['Check the cutout edges around hair and hem.', 'Confirm the photo shows the actual garment.'],
  // Captions, links, blog article and shoppable preview are shown with its content.
  campaignCopy: true,
  id: 'festive-edit',
  name: 'The Festive Edit',
  objective: 'Present the piece for the festive season, with no invented offer',
  mandatory: ['A portrait on-model photograph (about 2:3)', 'A checked transparent cutout of that photograph', 'Festive page copy, colour name and short features', 'Price and destination URL'],
  optional: ['Palette and crop positions', 'Short name, size-pricing and dispatch notes', 'A genuine festive photograph'],
  story: 'Celebrate in colour \u2192 details \u2192 made for moments \u2192 offer'
}, {
  code: 'F08',
  version: '1.0',
  assessment: 'Keyframes approved on 2026-12-14. Video and formats awaiting your review.',
  merchantChecks: ['Check the cutout edges around hair and hem.', 'Confirm the styling note matches what is sold.', 'Check the second page: its collage repeats parts of the same photo.'],
  campaignCopy: true,
  id: 'lifestyle-edit',
  name: 'The Lifestyle Edit',
  objective: 'Help the buyer picture the piece in their own life',
  mandatory: ['A portrait lifestyle photograph (about 2:3)', 'A checked transparent cutout of that photograph', 'Lifestyle page copy, verified features and a styling note', 'Price and destination URL'],
  optional: ['Palette, crop and pointer positions', 'Additional lifestyle photographs (not yet used)', 'Licensed music (not yet used)'],
  story: 'Hook collage \u2192 make it yours \u2192 style, your way \u2192 shop the look'
}];

// Archived: not offered for new previews. Source and configuration are kept so
// that existing campaigns and historical videos still render.
const ARCHIVED = [{
  code: 'T01',
  id: 'cinematic-reveal',
  name: 'Product Reveal',
  objective: 'Introduce the hero product',
  mandatory: ['One genuine product photograph (reused for the existing detail move)', 'Product name, price, destination URL and merchant branding'],
  optional: ['Separate detail photo', 'Merchant logo'],
  story: 'Hero push-in → title → detail pan → price and CTA'
}, {
  code: 'T02',
  id: 'product-craftsmanship',
  name: 'Product Craftsmanship',
  objective: 'Explain verified craft details',
  mandatory: ['One genuine photograph with visible product detail', 'At least two verified selling points'],
  optional: ['Separate detail or texture photographs'],
  story: 'Editorial title → detail inspection → craft notes → purchase card'
}, {
  code: 'T03',
  id: 'colour-collection',
  name: 'Colour and Collection Showcase',
  objective: 'Compare real products in a collection',
  mandatory: ['Hero photograph plus a distinct related product photograph', 'Verified related product ID, name, price and destination URL'],
  optional: ['Additional photographed colourways'],
  story: 'Collection introduction → paired products → individual product cards → explore CTA'
}, {
  code: 'T04',
  id: 'styling-lifestyle',
  name: 'Styling and Lifestyle',
  objective: 'Show how the product is worn',
  mandatory: ['A genuine styled or on-model photograph marked look', 'Verified styling guidance'],
  optional: ['A second authorised lifestyle photograph'],
  story: 'Magazine cover → styled portrait and notes → full look → shop the look'
}, {
  code: 'T05',
  id: 'three-reasons',
  name: 'Three Reasons to Buy',
  objective: 'Explain three factual reasons to choose',
  mandatory: ['One genuine product photograph', 'Three distinct verified selling points'],
  optional: ['Additional product photographs'],
  story: 'Question → reason 01 → reason 02 → reason 03 → price and CTA'
}, {
  code: 'T06',
  id: 'direct-sales',
  name: 'Direct Sales Advertisement',
  objective: 'Make price and purchase action clear',
  mandatory: ['One genuine product photograph', 'Verified price and product destination URL'],
  optional: ['Verified compare-at price', 'Merchant-supplied CTA'],
  story: 'Price-first offer → product and benefits → purchase card'
}];

function eligibility(id, product = {}) {
  const reasons = [];
  const photos = [...new Set((product.images || []).map(i => i.url).filter(Boolean))];
  if (!product.name || !product.checkoutUrl || !Number.isFinite(product.price)) reasons.push('Product name, verified price and destination URL are required.');
  if (!photos.length) reasons.push('Add a genuine product photograph.');
  if (id === 'cinematic-reveal' && (product.images || []).length < 2) reasons.push('The existing reveal needs hero and detail image slots; an authorised photo may be reused explicitly.');
  const features = [...new Set((product.features || []).map(s => s.trim()).filter(Boolean))];
  if (id === 'luxury-editorial') {
    if (!product.editorial?.cutoutUrl) reasons.push('Add a checked transparent cutout of the hero photograph.');
    const missing = ['openingLine', 'craftHeadline', 'detailCaption', 'craftLine', 'colourName', 'shortFeatures'].filter(k => !product.facts?.[k]);
    if (missing.length) reasons.push('Add verified editorial copy: ' + missing.join(', ') + '.');
  }
  if (id === 'crafted-perfection') {
    if (!product.editorial?.cutoutUrl) reasons.push('Add a checked transparent cutout of the hero photograph.');
    const missing = ['detailsHeadline', 'printTitle', 'printLine', 'finishTitle', 'finishLine', 'completeTitle'].filter(k => !product.facts?.[k]);
    if (missing.length) reasons.push('Add verified page copy: ' + missing.join(', ') + '.');
  }
  if (id === 'festive-edit') {
    if (!product.editorial?.cutoutUrl) reasons.push('Add a checked transparent cutout of the hero photograph.');
    const missing = ['festiveOpening', 'festiveDetails', 'festiveNotes', 'festiveStatement', 'colourName', 'shortFeatures'].filter(k => !product.facts?.[k]);
    if (missing.length) reasons.push('Add verified festive copy: ' + missing.join(', ') + '.');
  }
  if (id === 'lifestyle-edit') {
    if (!product.editorial?.cutoutUrl) reasons.push('Add a checked transparent cutout of the hero photograph.');
    const missing = ['lifestyleHook', 'lifestyleStyle', 'lifestyleStyleLines', 'lifestyleExpress', 'lifestyleCallouts', 'stylingNote', 'colourName'].filter(k => !product.facts?.[k]);
    if (missing.length) reasons.push('Add verified lifestyle copy: ' + missing.join(', ') + '.');
  }
  if (id === 'flagship-reveal-v2' && features.length < 2) reasons.push('Add at least two verified product features.');
  if (id === 'fashion-editorial' && (!product.description || !(product.images || []).some(i => i.role === 'look'))) reasons.push('Add a product description and an on-model photograph marked look.');
  if (id === 'colour-symphony' && (product.relatedProducts || []).filter(r => r.productId !== product.productId && r.imageUrl && !photos.includes(r.imageUrl) && r.checkoutUrl && Number.isFinite(r.price)).length < 2) reasons.push('Add at least two related products with their own genuine photos.');
  if (id === 'flagship-reveal' && features.length < 2) reasons.push('Add at least two verified product features.');
  if (id === 'product-craftsmanship' && features.length < 2) reasons.push('Add at least two verified product details.');
  if (id === 'three-reasons' && features.length < 3) reasons.push('Add three distinct verified selling points.');
  if (id === 'styling-lifestyle' && (!(product.images || []).some(i => i.role === 'look') || !product.facts?.styling)) reasons.push('Add an authorised look photograph and verified styling guidance.');
  if (id === 'colour-collection' && !(product.relatedProducts || []).some(r => r.productId !== product.productId && r.imageUrl && !photos.includes(r.imageUrl) && r.checkoutUrl && r.name && Number.isFinite(r.price))) reasons.push('Add a distinct related product with its own genuine photo, ID, name, price and destination.');
  return {
    eligible: reasons.length === 0,
    reasons,
    uniquePhotoCount: photos.length
  };
}
module.exports = {
  LIBRARY,
  ARCHIVED,
  eligibility
};
