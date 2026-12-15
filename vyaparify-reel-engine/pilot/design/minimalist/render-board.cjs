const path=require('node:path');
const {bundle}=require('@remotion/bundler');
const {openBrowser,selectComposition,renderStill}=require('@remotion/renderer');
(async()=>{const serveUrl=await bundle({entryPoint:path.join(__dirname,'board.jsx'),publicDir:__dirname});const browser=await openBrowser('chrome');try{const composition=await selectComposition({serveUrl,id:'F09-review-board',puppeteerInstance:browser});await renderStill({serveUrl,composition,puppeteerInstance:browser,output:path.join(__dirname,'approval-board.png')});}finally{await browser.close({silent:true})}})().catch(e=>{console.error(e);process.exitCode=1});
