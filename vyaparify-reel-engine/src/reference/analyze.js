'use strict';

// Reference analysis for new templates. Takes a reference video and writes a shot list:
// cut points, shot timing in frames at 30 fps, one keyframe still per shot, and the
// average colour of each shot. Used as the starting point for a new template.
//
// Limits (stated, not hidden): cuts only, not dissolves; no text, font or layout
// detection. Those need a person or an OCR/vision step.

const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const FPS = 30;

function run(bin, args, {encoding = 'utf8'} = {}) {
  const r = spawnSync(bin, args, {windowsHide: true, encoding, maxBuffer: 256 * 1024 * 1024});
  if (r.error) throw new Error(`${bin} could not start: ${r.error.message}`);
  return r;
}

function probeDuration(file, ffprobe = 'ffprobe') {
  const r = run(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', file]);
  const d = Number(String(r.stdout).trim());
  if (!Number.isFinite(d)) throw new Error(`could not read duration of ${file}`);
  return d;
}

// Cut times from ffmpeg's scene score. showinfo prints one line per selected frame.
function detectCuts(file, {threshold = 0.1, ffmpeg = 'ffmpeg'} = {}) {
  const r = run(ffmpeg, ['-hide_banner', '-i', file, '-filter:v', `select='gt(scene,${threshold})',showinfo`, '-an', '-f', 'null', '-']);
  const times = [];
  for (const line of String(r.stderr).split('\n')) {
    const m = /pts_time:([0-9.]+)/.exec(line);
    if (m && line.includes('showinfo')) times.push(Number(m[1]));
  }
  return [...new Set(times.map((t) => Math.round(t * 1000) / 1000))].sort((a, b) => a - b);
}

function averageColour(file, at, ffmpeg = 'ffmpeg') {
  const r = spawnSync(ffmpeg, ['-v', 'error', '-ss', String(at), '-i', file, '-frames:v', '1', '-vf', 'scale=1:1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {windowsHide: true, maxBuffer: 1024 * 1024});
  if (r.status !== 0 || r.stdout.length < 3) return null;
  const [R, G, B] = r.stdout;
  return '#' + [R, G, B].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function keyframe(file, at, out, ffmpeg = 'ffmpeg') {
  run(ffmpeg, ['-v', 'error', '-y', '-ss', String(at), '-i', file, '-frames:v', '1', '-vf', 'scale=270:-2', out], {encoding: 'buffer'});
}

function analyse(file, {outDir, threshold = 0.1, ffmpeg = 'ffmpeg', ffprobe = 'ffprobe'} = {}) {
  const abs = path.resolve(file);
  if (!fs.existsSync(abs)) throw new Error(`reference not found: ${abs}`);
  const name = path.basename(abs, path.extname(abs)).replace(/[^A-Za-z0-9_-]+/g, '-');
  const dir = path.resolve(outDir || path.join(__dirname, '..', '..', 'output', 'reference', name));
  fs.mkdirSync(dir, {recursive: true});

  const duration = probeDuration(abs, ffprobe);
  const cuts = detectCuts(abs, {threshold, ffmpeg}).filter((t) => t > 0.05 && t < duration - 0.05);
  const bounds = [0, ...cuts, duration];

  const shots = [];
  for (let i = 0; i < bounds.length - 1; i += 1) {
    const start = bounds[i];
    const end = bounds[i + 1];
    const mid = (start + end) / 2;
    const frame = `shot-${String(i + 1).padStart(2, '0')}.jpg`;
    keyframe(abs, mid, path.join(dir, frame), ffmpeg);
    shots.push({
      index: i + 1,
      startSec: round(start),
      endSec: round(end),
      durationSec: round(end - start),
      startFrame: Math.round(start * FPS),
      durationFrames: Math.round((end - start) * FPS),
      averageColour: averageColour(abs, mid, ffmpeg),
      keyframe: frame,
    });
  }

  const result = {
    source: abs,
    durationSec: round(duration),
    fps: FPS,
    cutThreshold: threshold,
    shotCount: shots.length,
    averageShotSec: round(duration / shots.length),
    shots,
    notDetected: ['text content', 'font families', 'exact text positions', 'dissolve transitions'],
  };
  fs.writeFileSync(path.join(dir, 'shot-list.json'), JSON.stringify(result, null, 2));
  return {dir, ...result};
}

function round(n) {
  return Math.round(n * 1000) / 1000;
}

module.exports = {analyse, detectCuts, probeDuration};

if (require.main === module) {
  const file = process.argv[2];
  if (!file) {
    console.error('usage: node src/reference/analyze.js <reference.mp4> [outDir]');
    process.exit(2);
  }
  const r = analyse(file, {outDir: process.argv[3]});
  console.log(`shots: ${r.shotCount}, duration ${r.durationSec}s, average shot ${r.averageShotSec}s`);
  console.log(`written: ${path.join(r.dir, 'shot-list.json')}`);
}
