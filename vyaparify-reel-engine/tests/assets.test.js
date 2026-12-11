'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {isPrivateHost, resolveSource, AssetPipeline} = require('../src/render/assets');
const {imageArgs, videoArgs, probeDurationArgs, Ffmpeg, runBinary} = require('../src/render/ffmpeg');
const {PermanentError, TransientError, isRetryable} = require('../src/errors');
const {assertSafeKey} = require('../src/storage/keys');
const {LocalStorage} = require('../src/storage/local');

const SECURE = {allowPrivateAssetUrls: false, allowLocalAssetPaths: false};

test('private, loopback and metadata hosts are blocked', () => {
  for (const host of ['localhost', '127.0.0.1', '10.1.2.3', '192.168.0.9', '172.16.5.5', '169.254.169.254', 'svc.internal', '[::1]']) {
    assert.equal(isPrivateHost(host), true, host);
  }
  for (const host of ['cdn.example.com', '8.8.8.8', '172.32.0.1']) {
    assert.equal(isPrivateHost(host), false, host);
  }
});

test('asset sources: remote private URLs and local paths are refused by default', () => {
  assert.throws(() => resolveSource('http://127.0.0.1:9/x.jpg', SECURE), (e) => e.code === 'ASSET_HOST_BLOCKED');
  assert.throws(() => resolveSource('/etc/passwd', SECURE), (e) => e.code === 'ASSET_LOCAL_DISABLED');
  assert.equal(resolveSource('https://cdn.example.com/a.jpg', SECURE).type, 'remote');
  assert.equal(resolveSource('/tmp/a.jpg', {...SECURE, allowLocalAssetPaths: true}).type, 'local');
});

test('FFmpeg argument builders produce 9:16 output and never use a shell', () => {
  const img = imageArgs({input: 'in.raw', output: 'out.jpg'});
  assert.ok(img.includes('-map_metadata') && img.includes('out.jpg'));
  const vid = videoArgs({input: 'in.raw', output: 'out.mp4', maxSeconds: 8});
  const vf = vid[vid.indexOf('-vf') + 1];
  assert.match(vf, /scale=1080:1920/);
  assert.match(vf, /crop=1080:1920/);
  assert.ok(vid.includes('-an'), 'audio stripped from clips');
  assert.deepEqual(probeDurationArgs('f.mp4').slice(-1), ['f.mp4']);
});

test('pipeline downloads remote images, normalises them and rewrites URLs to the render route', async () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'assets-'));
  const calls = [];
  const fakeFfmpeg = {
    image: async (input, output) => {
      calls.push(['image', path.basename(output)]);
      fs.writeFileSync(output, 'jpg');
    },
    video: async (input, output) => {
      calls.push(['video', path.basename(output)]);
      fs.writeFileSync(output, 'mp4');
    },
  };
  const fetchImpl = async () => new Response(Buffer.from('bytes'), {status: 200, headers: {'content-length': '5'}});
  const pipeline = new AssetPipeline({ffmpeg: fakeFfmpeg, security: SECURE, fetchImpl});

  const props = {
    brand: {logoUrl: 'https://cdn.example.com/logo.png'},
    media: {images: [{url: 'https://cdn.example.com/a.jpg'}], videos: [{url: 'https://cdn.example.com/c.mp4'}]},
    music: null,
    voiceOver: null,
  };
  const out = await pipeline.prepare({inputProps: props, workDir: work, jobId: 'vid_1', renderToken: 'tok', renderAssetBaseUrl: 'http://127.0.0.1:4000'});

  assert.equal(out.inputProps.media.images[0].url, 'http://127.0.0.1:4000/_render/vid_1/tok/img-0.jpg');
  assert.equal(out.inputProps.media.videos[0].url, 'http://127.0.0.1:4000/_render/vid_1/tok/vid-0.mp4');
  assert.equal(out.inputProps.brand.logoUrl, 'http://127.0.0.1:4000/_render/vid_1/tok/logo.png');
  assert.deepEqual(calls, [['image', 'img-0.jpg'], ['video', 'vid-0.mp4']]);
  assert.equal(fs.existsSync(path.join(work, 'assets', 'img-0.raw')), false, 'raw download removed');
  fs.rmSync(work, {recursive: true, force: true});
});

test('pipeline classifies download failures: 404 is permanent, 503 is transient', async () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'assets-'));
  const make = (status) =>
    new AssetPipeline({
      ffmpeg: {image: async () => {}},
      security: SECURE,
      fetchImpl: async () => new Response('', {status}),
    });
  const base = {brand: {logoUrl: null}, media: {images: [{url: 'https://cdn.example.com/a.jpg'}], videos: []}, music: null, voiceOver: null};
  const args = {workDir: work, jobId: 'vid_2', renderToken: 't', renderAssetBaseUrl: 'http://x'};

  await assert.rejects(make(404).prepare({inputProps: base, ...args}), (e) => e instanceof PermanentError && e.code === 'ASSET_FETCH_FAILED');
  await assert.rejects(make(503).prepare({inputProps: base, ...args}), (e) => e instanceof TransientError && isRetryable(e));
  fs.rmSync(work, {recursive: true, force: true});
});

test('pipeline refuses unsupported logo formats and oversize downloads', async () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'assets-'));
  const pipeline = new AssetPipeline({
    ffmpeg: {image: async () => {}},
    security: SECURE,
    fetchImpl: async () => new Response(Buffer.from('x'), {status: 200}),
    limits: {imageBytes: 10, videoBytes: 10, audioBytes: 10, fetchTimeoutMs: 1000},
  });
  const logoProps = {brand: {logoUrl: 'https://cdn.example.com/logo.exe'}, media: {images: [], videos: []}, music: null, voiceOver: null};
  await assert.rejects(
    pipeline.prepare({inputProps: logoProps, workDir: work, jobId: 'v', renderToken: 't', renderAssetBaseUrl: 'http://x'}),
    (e) => e.code === 'ASSET_FORMAT_UNSUPPORTED',
  );

  const big = new AssetPipeline({
    ffmpeg: {image: async () => {}},
    security: SECURE,
    fetchImpl: async () => new Response(Buffer.alloc(100), {status: 200}),
    limits: {imageBytes: 10, videoBytes: 10, audioBytes: 10, fetchTimeoutMs: 1000},
  });
  const imgProps = {brand: {logoUrl: null}, media: {images: [{url: 'https://cdn.example.com/a.jpg'}], videos: []}, music: null, voiceOver: null};
  await assert.rejects(big.prepare({inputProps: imgProps, workDir: work, jobId: 'v', renderToken: 't', renderAssetBaseUrl: 'http://x'}), (e) => e.code === 'ASSET_TOO_LARGE');
  fs.rmSync(work, {recursive: true, force: true});
});

test('storage keys cannot escape the output directory', async () => {
  assert.throws(() => assertSafeKey('../etc/passwd'));
  assert.throws(() => assertSafeKey('/abs/path.mp4'));
  assert.equal(assertSafeKey('merchant_1/vpc_abc.mp4'), 'merchant_1/vpc_abc.mp4');

  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'out-'));
  const src = path.join(out, 'src.mp4');
  fs.writeFileSync(src, 'video');
  const storage = new LocalStorage({outputDir: out, publicBaseUrl: 'https://api.example.com'});
  const stored = await storage.put({key: 'nidhi/vpc_1.mp4', filePath: src});
  assert.equal(stored.url, 'https://api.example.com/files/nidhi/vpc_1.mp4');
  assert.equal(fs.readFileSync(path.join(out, 'nidhi', 'vpc_1.mp4'), 'utf8'), 'video');
  fs.rmSync(out, {recursive: true, force: true});
});

test('FFmpeg wrapper reports a missing binary as permanent', async () => {
  await assert.rejects(runBinary('definitely-not-a-real-binary-xyz', []), (e) => e.retryable === false);
});

test('FFmpeg generates a real clip and ffprobe reads its duration', {skip: !hasFfmpeg()}, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-'));
  const src = path.join(dir, 'src.mp4');
  await runBinary('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=30:duration=2', '-pix_fmt', 'yuv420p', src]);
  const ff = new Ffmpeg();
  const out = path.join(dir, 'vertical.mp4');
  await ff.video(src, out, 8);
  const seconds = await ff.duration(out);
  assert.ok(Math.abs(seconds - 2) < 0.2, `duration ${seconds}`);
  fs.rmSync(dir, {recursive: true, force: true});
});

function hasFfmpeg() {
  const r = require('node:child_process').spawnSync('ffmpeg', ['-version'], {windowsHide: true});
  return r.status === 0;
}
