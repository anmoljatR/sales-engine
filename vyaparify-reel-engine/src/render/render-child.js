'use strict';

// Child-process entry point. Each render or still runs in its own process so a
// Chromium crash, hang, or socket problem cannot take the API down with it.
// The parent sends one job over IPC and this process exits after reporting.

const {createRemotionRenderer} = require('./remotionRenderer');

function send(message) {
  if (process.send) process.send(message);
}

process.once('message', async (job) => {
  const renderer = createRemotionRenderer({
    entryPoint: job.entryPoint,
    frameConcurrency: job.frameConcurrency,
    timeoutMs: job.timeoutMs,
  });
  try {
    let result;
    if (job.op === 'render') {
      result = await renderer.render({...job.args, serveUrl: job.serveUrl, onProgress: (p) => send({type: 'progress', progress: p})});
    } else if (job.op === 'stills') {
      result = await renderer.stills({...job.args, serveUrl: job.serveUrl});
    } else if (job.op === 'still') {
      result = await renderer.still({...job.args, serveUrl: job.serveUrl});
    } else {
      throw new Error(`Unknown render op: ${job.op}`);
    }
    send({type: 'done', result: {...result, resourceUsage: {...process.resourceUsage(), scope: 'renderer Node process; excludes Chromium and FFmpeg processes'}}});
  } catch (err) {
    send({type: 'error', message: err.message, code: err.code || 'RENDER_FAILED', retryable: err.retryable !== false});
  }
  // Remotion may print warnings while closing Chromium; the result is already sent.
  setTimeout(() => process.exit(0), 100).unref();
});
