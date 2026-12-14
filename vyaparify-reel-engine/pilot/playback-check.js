'use strict';

// Plays each selected preview (CODES, default L01) from start to end in installed Chrome at phone
// viewport sizes, saves screenshots taken during playback, and records decoder
// statistics. It checks that playback works; it does not judge creative quality.
//   node pilot/playback-check.js   (review server must be running)

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {spawn} = require('node:child_process');

const BASE = process.env.REVIEW_URL || 'http://127.0.0.1:4301';
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const CAMPAIGN = 'cmp_vQPlLcUMhCaNbYs-';
const OUT = path.join(__dirname, 'output/flagship-playback');
const VIEWPORTS = [[390, 844], [360, 800]];
const SHOTS = [2, 8, 12, 19];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  fs.mkdirSync(OUT, {recursive: true});
  const key = fs.readFileSync(path.join(__dirname, 'data/merchant-key.txt'), 'utf8').trim();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'vy-playback-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${profile}`, '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-accelerated-video-decode', 'about:blank']);
  try {
    let target;
    for (let i = 0; i < 50 && !target; i++) {
      await sleep(200);
      target = await fetch('http://127.0.0.1:9333/json').then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null);
    }
    if (!target) throw new Error('Chrome did not start');
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener('open', r, {once: true}));
    let id = 0;
    const pending = new Map();
    ws.addEventListener('message', (e) => {
      const m = JSON.parse(e.data);
      if (pending.has(m.id)) pending.get(m.id)(m);
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const n = ++id;
      pending.set(n, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result)));
      ws.send(JSON.stringify({id: n, method, params}));
    });
    const run = async (expression) => (await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true})).result.value;
    const shot = async (file) => fs.writeFileSync(path.join(OUT, file), Buffer.from((await send('Page.captureScreenshot', {format: 'png'})).data, 'base64'));
    const open = async () => {
      await send('Page.navigate', {url: `${BASE}/campaign/${CAMPAIGN}`});
      await sleep(3000);
    };

    await send('Page.enable');
    await send('Page.addScriptToEvaluateOnNewDocument', {source: `sessionStorage.setItem('vyaparify_campaign_key', ${JSON.stringify(key)})`});

    const {templates} = await fetch(`${BASE}/v1/campaigns/${CAMPAIGN}/templates`, {headers: {Authorization: `Bearer ${key}`}}).then((r) => r.json());
    const flagship = templates.filter((t) => (process.env.CODES || 'L01').split(',').includes(t.code) && t.preview && t.preview.videoUrl);
    const report = [];

    for (const [width, height] of VIEWPORTS) {
      await send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 2, mobile: true});
      await open();
      const layout = await run(`({cards: document.querySelectorAll('.template-card').length, horizontalOverflow: document.documentElement.scrollWidth - innerWidth})`);
      await run(`document.querySelector('.template-card').scrollIntoView()`);
      await sleep(500);
      await shot(`ui-${width}x${height}.png`);

      for (const t of flagship) {
        const name = `${t.code}-v${t.version}-${width}x${height}`;
        // Full-screen player, as a Reel appears on a phone.
        await run(`document.body.innerHTML = '<video muted playsinline style="position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#000"></video>';
          window.v = document.querySelector('video'); v.src = ${JSON.stringify(t.preview.videoUrl)};
          new Promise((ok, bad) => { v.oncanplaythrough = ok; v.onerror = () => bad(new Error('decode failed')); v.load(); })`);
        const started = Date.now();
        await run(`window.waits = 0; v.onwaiting = () => waits++; v.play()`);
        for (const at of SHOTS) {
          await run(`new Promise((r) => { const t0 = Date.now(); const tick = () => (v.currentTime >= ${at} || v.ended || Date.now() - t0 > 30000) ? r() : setTimeout(tick, 100); tick(); })`);
          await shot(`${name}-${at}s.png`);
        }
        await run(`new Promise((r) => { if (v.ended) return r(); v.addEventListener('ended', r, {once: true}); setTimeout(r, 30000); })`);
        const stats = await run(`(() => { const q = v.getVideoPlaybackQuality(); return {reachedSeconds: v.currentTime, ended: v.ended, duration: v.duration, width: v.videoWidth, height: v.videoHeight, totalFrames: q.totalVideoFrames, droppedFrames: q.droppedVideoFrames, stalls: waits}; })()`);
        report.push({template: t.code, version: t.version, viewport: `${width}x${height}`, wallSeconds: (Date.now() - started) / 1000, ...stats, layout});
        console.log(JSON.stringify(report.at(-1)));
        await open();
      }
    }
    fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
    ws.close();
  } finally {
    chrome.kill();
    await sleep(500);
    fs.rmSync(profile, {recursive: true, force: true});
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
