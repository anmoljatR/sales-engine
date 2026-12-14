'use strict';

const path = require('node:path');
const {fork} = require('node:child_process');
const {PermanentError, TransientError} = require('../errors');
const {createBundleCache} = require('./remotionRenderer');

const CHILD = path.join(__dirname, 'render-child.js');

// Renders each job in a fresh child process. The bundle is built once in the
// parent and its URL is passed to every child, so only Chromium work is repeated.
//
// The parent treats the child as untrusted: it enforces a timeout, maps a crash
// to a retryable error, and never shares a browser between jobs.
function createProcessRenderer({
  entryPoint,
  frameConcurrency = 2,
  timeoutMs = 600000,
  logger = null,
  bundleCache = createBundleCache({entryPoint, logger}),
  forkImpl = fork,
}) {
  function run(op, args) {
    return new Promise((resolve, reject) => {
      bundleCache
        .getServeUrl()
        .then((serveUrl) => {
          const child = forkImpl(CHILD, [], {
            stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
            windowsHide: true,
            env: process.env,
          });
          let settled = false;
          const finish = (fn, value) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            fn(value);
          };
          const timer = setTimeout(() => {
            child.kill('SIGKILL');
            finish(reject, new TransientError(`render exceeded ${timeoutMs}ms`, 'RENDER_TIMEOUT'));
          }, timeoutMs);
          timer.unref?.();

          child.stdout?.on('data', (d) => logger?.debug('render child stdout', {text: String(d).slice(-500)}));
          child.stderr?.on('data', (d) => logger?.debug('render child stderr', {text: String(d).slice(-500)}));

          child.on('message', (msg) => {
            if (msg.type === 'progress') args.onProgress?.(msg.progress);
            else if (msg.type === 'done') finish(resolve, msg.result);
            else if (msg.type === 'error') {
              finish(reject, msg.retryable ? new TransientError(msg.message, msg.code) : new PermanentError(msg.message, msg.code));
            }
          });
          child.on('error', (err) => finish(reject, new TransientError(`render process error: ${err.message}`, 'RENDER_PROCESS_ERROR')));
          child.on('exit', (code, signal) => {
            finish(reject, new TransientError(`render process ended early (code ${code}, signal ${signal})`, 'RENDER_PROCESS_CRASH'));
          });

          const {onProgress, ...serialisable} = args; // functions cannot cross IPC
          child.send({op, entryPoint, frameConcurrency, timeoutMs, serveUrl, args: serialisable});
        })
        .catch(reject);
    });
  }

  return {
    render: (args) => run('render', args),
    still: (args) => run('still', args),
    stills: (args) => run('stills', args),
  };
}

module.exports = {createProcessRenderer};
