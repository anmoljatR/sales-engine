'use strict';
const fs=require('node:fs'),path=require('node:path');
const {bundle}=require('@remotion/bundler');
const {openBrowser,selectComposition,renderStill,renderMedia}=require('@remotion/renderer');
const {buildInputProps}=require('../src/engine/productMapper');
const {FORMATS}=require('../src/formats/formats');
const fixture=require('./fixtures/rani-pink-shirt.json');
const design=require('./design/minimalist/campaign.json');
const out=path.join(__dirname,'output/f09');fs.mkdirSync(out,{recursive:true});
const product={...fixture.product,compareAtPrice:null,productId:fixture.productId,facts:{...fixture.facts,minimalistConfig:JSON.stringify(design)},editorial:{cutoutUrl:'/public/cutout.png'}};
const request={templateId:'minimalist-perfection',durationSeconds:15,language:'en',objective:'conversion',merchantId:fixture.merchantId,businessName:fixture.businessName,brand:fixture.brand,copy:{cta:design.cta}};
const props=buildInputProps({request,product,contentId:'f09-minimalist'});props.media.images=[{url:'/public/hero.webp',role:'look'}];props.media.cutout={url:'/public/cutout.png'};
fs.writeFileSync(path.join(out,'input-props.json'),JSON.stringify(props,null,2));
(async()=>{const serveUrl=await bundle({entryPoint:path.join(__dirname,'../src/remotion/index.jsx'),publicDir:path.join(__dirname,'design/luxury-editorial/assets')});const browser=await openBrowser('chrome');try{
  const composition=await selectComposition({serveUrl,id:request.templateId,inputProps:props,puppeteerInstance:browser});
  if(!process.argv.includes('--stills-only')) {
    let last=-1;
    await renderMedia({serveUrl,composition,inputProps:props,puppeteerInstance:browser,codec:'h264',crf:18,pixelFormat:'yuv420p',muted:true,concurrency:2,outputLocation:path.join(out,'minimalist-perfection.mp4'),onProgress:({progress})=>{const n=Math.floor(progress*10);if(n!==last){last=n;console.log('Video',n*10+'%');}}});
  }
  for(const [i,frame] of [90,198,310,422].entries())await renderStill({serveUrl,composition,inputProps:props,puppeteerInstance:browser,frame,output:path.join(out,'settled-'+(i+1)+'.png')});
  for(const [format,spec] of Object.entries(FORMATS)){for(let slide=0;slide<(spec.slides||1);slide++){
    const inputProps={...props,format,slide};const composition=await selectComposition({serveUrl,id:'template-format',inputProps,puppeteerInstance:browser});
    const name=format+(spec.slides?'-'+(slide+1):'');await renderStill({serveUrl,composition,inputProps,puppeteerInstance:browser,output:path.join(out,name+'.png')});console.log('Rendered',name,composition.width+'x'+composition.height);
  }}
}finally{await browser.close({silent:true});}})().catch(e=>{console.error(e);process.exitCode=1});
