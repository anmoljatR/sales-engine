const test=require('node:test'),assert=require('node:assert/strict');
const {buildInputProps}=require('../src/engine/productMapper');
const {loadTemplates}=require('../src/templates/registry');
const {eligibility}=require('../src/templates/library');
test('F09 accepts a standalone product and does not leak pilot merchant or apparel claims',async()=>{
 const {content}=await import('../src/templates/minimalist-perfection/content.js');
 const product={productId:'vase',name:'Stoneware Vase',price:1200,currency:'INR',features:['Hand glazed','Height 24 cm'],images:[{url:'https://example.com/vase.jpg'}],checkoutUrl:'https://example.com/vase'};
 const request={templateId:'minimalist-perfection',durationSeconds:15,merchantId:'ceramics',businessName:'Clay Studio',brand:{colors:{}},copy:{cta:'View vase'}};
 const props=buildInputProps({request,product,contentId:'test'}),d=content(props);
 assert.equal(d.brand,'Clay Studio');assert.equal(d.cutout,null);assert.equal(d.hero,product.images[0].url);assert.deepEqual(d.details.points,product.features);
 assert.doesNotMatch(JSON.stringify(d),/Nidhi|Bandhani|Rani Pink|XL|shirt/i);
 assert.equal(eligibility('minimalist-perfection',product).eligible,true);
 assert.deepEqual(loadTemplates().get('minimalist-perfection').durations,[15]);
});
test('F09 configuration cannot override current merchant or price, and invalid JSON is rejected',async()=>{
 const {content}=await import('../src/templates/minimalist-perfection/content.js');
 const p={brand:{businessName:'Current merchant'},product:{priceLabel:'₹900',facts:{minimalistConfig:JSON.stringify({brand:'Stale merchant',price:'₹1',opening:['Custom','Headline'],palette:{sage:'#111111'}})}},media:{images:[{url:'https://example.com/photo.jpg'}]}};
 const d=content(p);assert.equal(d.brand,'Current merchant');assert.equal(d.price,'₹900');assert.deepEqual(d.opening,['Custom','Headline']);assert.equal(d.palette.sage,'#111111');
 p.product.facts.minimalistConfig='{';assert.throws(()=>content(p),/Invalid minimalistConfig/);
});
