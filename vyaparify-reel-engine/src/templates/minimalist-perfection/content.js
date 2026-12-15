// Uses the existing catalogue facts/configuration channel. No pilot merchant in runtime defaults.
export function content(props) {
  const p=props.product||{}, f=p.facts||{}, images=props.media?.images||[];
  let custom={};
  if(f.minimalistConfig) { try {custom=JSON.parse(f.minimalistConfig);} catch {throw new Error('Invalid minimalistConfig JSON');} }
  const palette={ivory:'#F4F1EA',stone:'#DDD7CC',sand:'#E6DAC6',sage:'#A9B1A0',charcoal:'#1E1E1C',...p.palette,...custom.palette};
  const d={brand:props.brand?.businessName||'',name:[f.shortName||p.name||'',''],colourName:f.colourName||'',accent:props.brand?.colors?.accent||palette.charcoal,
    price:p.priceLabel||'',terms:[f.xlShort||f.xlPricing,f.dispatchShort||f.dispatch].filter(Boolean),cta:props.copy?.cta||'Shop now',
    opening:['Less noise.','More style.'],details:{title:['Considered','details.'],points:(p.features||[]).slice(0,3)},
    identity:{word:'Distinct',tail:'by design.',points:(p.features||[]).slice(0,3).map((v,i)=>[String(i+1).padStart(2,'0'),v])},
    category:f.category||'The details',imageWidth:1023,imageHeight:1537,figurePosition:'50% 100%',crops:{},...custom,palette,
    hero:images[0]?.url||'',cutout:props.media?.cutout?.url||null};
  // Current catalogue identity and pricing always win over stored art direction.
  d.brand=props.brand?.businessName||d.brand;d.price=p.priceLabel||d.price;
  if(props.copy?.cta)d.cta=props.copy.cta;
  if(props.copy?.headline)d.opening=[props.copy.headline,props.copy.subheadline||d.opening[1]];
  return d;
}
