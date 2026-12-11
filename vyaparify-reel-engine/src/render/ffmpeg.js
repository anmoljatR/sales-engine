'use strict';

const {spawn} = require('node:child_process');
const {PermanentError, TransientError} = require('../errors');

// FFmpeg is used for media preparation (before rendering) and output checks
// (after rendering). Arguments are always passed as arrays, never through a
// shell, so merchant-supplied paths cannot inject commands.

const TARGET = {width: 1080, height: 1920, fps: 30};

function imageArgs({input, output, maxSide = 2160}) {
  return [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-i', input,
    '-map_metadata', '-1',
    '-vf', `scale=w='min(${maxSide},iw)':h='min(${maxSide},ih)':force_original_aspect_ratio=decrease`,
    '-frames:v', '1',
    '-q:v', '2',
    output,
  ];
}

// Clips are cropped to 9:16 and capped in length. Audio is dropped because
// music and voice-over come from licensed tracks, not from the clip.
function videoArgs({input, output, maxSeconds = 8}) {
  return [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-i', input,
    '-t', String(maxSeconds),
    '-an',
    '-map_metadata', '-1',
    '-vf', `scale=${TARGET.width}:${TARGET.height}:force_original_aspect_ratio=increase,crop=${TARGET.width}:${TARGET.height},fps=${TARGET.fps},format=yuv420p`,
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', '20',
    '-movflags', '+faststart',
    output,
  ];
}

function probeDurationArgs(file) {
  return ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', file];
}

function runBinary(bin, args, {timeoutMs = 300000} = {}) {
  return new Promise((resolve, reject) => {
    let child;
    try {
      child = spawn(bin, args, {windowsHide: true, stdio: ['ignore', 'pipe', 'pipe']});
    } catch (err) {
      reject(new PermanentError(`Could not start ${bin}: ${err.message}`, 'FFMPEG_UNAVAILABLE'));
      return;
    }
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => {
      stdout += d;
    });
    child.stderr.on('data', (d) => {
      stderr = (stderr + d).slice(-4000);
    });
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new TransientError(`${bin} timed out after ${timeoutMs}ms`, 'FFMPEG_TIMEOUT'));
    }, timeoutMs);
    child.on('error', (err) => {
      clearTimeout(timer);
      const code = err.code === 'ENOENT' ? 'FFMPEG_UNAVAILABLE' : 'FFMPEG_FAILED';
      reject(new PermanentError(`${bin} failed to start: ${err.message}`, code));
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve({stdout, stderr});
      else reject(new PermanentError(`${bin} exited with ${code}: ${stderr.trim() || 'no output'}`, 'MEDIA_DECODE_FAILED'));
    });
  });
}

class Ffmpeg {
  constructor({ffmpegPath = 'ffmpeg', ffprobePath = 'ffprobe', timeoutMs = 300000, run = runBinary} = {}) {
    this.ffmpegPath = ffmpegPath;
    this.ffprobePath = ffprobePath;
    this.timeoutMs = timeoutMs;
    this.run = run;
  }

  image(input, output) {
    return this.run(this.ffmpegPath, imageArgs({input, output}), {timeoutMs: this.timeoutMs});
  }

  video(input, output, maxSeconds = 8) {
    return this.run(this.ffmpegPath, videoArgs({input, output, maxSeconds}), {timeoutMs: this.timeoutMs});
  }

  async duration(file) {
    const {stdout} = await this.run(this.ffprobePath, probeDurationArgs(file), {timeoutMs: 60000});
    const seconds = Number(stdout.trim());
    return Number.isFinite(seconds) ? seconds : null;
  }
}

module.exports = {Ffmpeg, imageArgs, videoArgs, probeDurationArgs, runBinary, TARGET};
