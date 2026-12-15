'use strict';

// node pilot/design/minimalist/render.js
const path = require('node:path');
const fs = require('node:fs');
const inputProps = JSON.parse(fs.readFileSync(process.argv[2] || path.join(__dirname,'campaign.json'),'utf8'));
const publicDir = path.resolve(process.argv[3] || path.join(__dirname,'../luxury-editorial/assets'));
const outputDir = path.resolve(process.argv[4] || path.join(__dirname,'keyframes'));
fs.mkdirSync(outputDir,{recursive:true});
const {bundle} = require('@remotion/bundler');
const {openBrowser, renderStill, selectComposition} = require('@remotion/renderer');

(async () => {
  const serveUrl = await bundle({entryPoint: path.join(__dirname, 'index.jsx'), publicDir});
  const puppeteerInstance = await openBrowser('chrome');
  for (const id of ['m1-opening', 'm2-details', 'm3-identity', 'm4-purchase']) {
    const composition = await selectComposition({serveUrl, id, inputProps, puppeteerInstance});
    await renderStill({composition, serveUrl, inputProps, puppeteerInstance, output: path.join(outputDir, id + '.png')});
    console.log('rendered', id);
  }
  await puppeteerInstance.close({silent: true});
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
