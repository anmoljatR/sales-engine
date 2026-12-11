'use strict';

const fs = require('node:fs/promises');
const {createContainer} = require('./container');
const {createApp} = require('./app');

// Boots the HTTP API and the render workers in one process. Scale out by
// running more processes with RENDER_CONCURRENCY tuned per machine.
async function start(overrides = {}) {
  const container = createContainer(overrides);
  const {config, logger, store, queue, engine, renderer} = container;

  for (const dir of [config.dataDir, config.outputDir, config.workDir]) {
    await fs.mkdir(dir, {recursive: true});
  }
  await require('./deployment/snapshot').restoreSnapshot(config);
  await store.load();
  engine.recoverPending();
  queue.start();

  const app = createApp(container);
  const server = await new Promise((resolve, reject) => {
    const s = app.listen(config.port, config.host, () => resolve(s));
    s.on('error', reject);
  });
  const address = server.address();
  logger.info('vyaparify reel engine listening', {port: address.port, host: config.host, storage: config.storage.driver});

  let closing = null;
  const close = () => {
    if (!closing) {
      closing = (async () => {
        logger.info('shutting down');
        await new Promise((resolve) => server.close(resolve));
        await queue.stop();
        await container.worker.drainWebhooks();
        await store.close();
        await renderer.close?.();
      })();
    }
    return closing;
  };

  return {...container, app, server, port: address.port, close};
}

async function main() {
  const instance = await start();
  const shutdown = async (signal) => {
    instance.logger.info('signal received', {signal});
    await instance.close();
    process.exit(0);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = {start};
