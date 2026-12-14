// Makes a transparent cutout for the Luxury Fashion Editorial template.
// usage: node pilot/make-cutout.js <model.onnx> <photo> <cutout.png>
// Needs, outside the app dependencies: npm i --no-save --ignore-scripts onnxruntime-node sharp
// Model used for the pilot: BiRefNet general lite (MIT), from the rembg v0.0.0 release assets.
// A person must check the edges before the cutout is used.
// Writes the original pixels with a new alpha channel. RGB values are not changed.
const ort = require('onnxruntime-node');
const sharp = require('sharp');
const [, , model, input, output] = process.argv;
(async () => {
  const S = 1024;
  const {width, height} = await sharp(input).metadata();
  const small = await sharp(input).resize(S, S, {fit: 'fill'}).removeAlpha().raw().toBuffer();
  const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
  const data = new Float32Array(3 * S * S);
  for (let i = 0; i < S * S; i++) for (let c = 0; c < 3; c++) data[c * S * S + i] = (small[i * 3 + c] / 255 - mean[c]) / std[c];
  const session = await ort.InferenceSession.create(model);
  const result = await session.run({[session.inputNames[0]]: new ort.Tensor('float32', data, [1, 3, S, S])});
  const out = result[session.outputNames.at(-1)].data;
  const mask = Buffer.alloc(S * S);
  for (let i = 0; i < S * S; i++) mask[i] = Math.round(255 / (1 + Math.exp(-out[i])));
  const alpha = await sharp(mask, {raw: {width: S, height: S, channels: 1}}).resize(width, height, {fit: 'fill'}).toColourspace('b-w').raw().toBuffer();
  const rgb = await sharp(input).removeAlpha().raw().toBuffer();
  await sharp(rgb, {raw: {width, height, channels: 3}}).joinChannel(alpha, {raw: {width, height, channels: 1}}).png().toFile(output);
  console.log('ok', width, height);
})();
