'use strict';

// Generates PLACEHOLDER media for the demo with FFmpeg's test-pattern sources.
// These are not product photographs. Replace them with the merchant's real
// Bandhani photos and footage before any publishing.
//
// Usage: node demo/make-placeholders.js [outputDir]

const path = require('node:path');
const fs = require('node:fs/promises');
const {runBinary} = require('../src/render/ffmpeg');

const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';

const PLATES = [1, 2, 3, 4].map((n) => ({name: `placeholder-look-${n}.jpg`, src: 'testsrc2=size=1080x1350:rate=1'}));

async function main() {
  const outDir = path.resolve(process.argv[2] || path.join(__dirname, 'assets'));
  await fs.mkdir(outDir, {recursive: true});

  for (const plate of PLATES) {
    await runBinary(FFMPEG, [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-f', 'lavfi', '-i', plate.src,
      '-frames:v', '1', '-q:v', '3',
      path.join(outDir, plate.name),
    ]);
  }

  // Logo placeholder: a flat square with a contrasting border.
  await runBinary(FFMPEG, [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'lavfi', '-i', 'color=c=0x1d3557:s=512x512,drawbox=x=40:y=40:w=432:h=432:color=0xf1faee@1:t=24',
    '-frames:v', '1',
    path.join(outDir, 'placeholder-logo.png'),
  ]);

  // Six-second vertical clip for the video-clip path of the templates.
  await runBinary(FFMPEG, [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'lavfi', '-i', 'testsrc2=size=1080x1920:rate=30:duration=6',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p',
    path.join(outDir, 'placeholder-clip.mp4'),
  ]);

  return outDir;
}

if (require.main === module) {
  main()
    .then((dir) => console.log(`Placeholder media written to ${dir}`))
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}

module.exports = {main, PLATES};
