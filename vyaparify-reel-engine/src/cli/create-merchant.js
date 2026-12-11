'use strict';

// Usage:
//   npm run merchant:create -- --id nidhi-jain-kumar --name "Nidhi Jain Kumar"
//
// Prints the API key once. Only its SHA-256 hash is stored, so a lost key
// cannot be recovered; create a new one instead.

const {loadConfig} = require('../config');
const {createContainer} = require('../container');

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      out[argv[i].slice(2)] = argv[i + 1];
      i += 1;
    }
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.id || !args.name) {
    console.error('Usage: npm run merchant:create -- --id <merchantId> --name "<Business name>"');
    process.exit(2);
  }
  const container = createContainer({config: loadConfig(), logger: {debug() {}, info() {}, warn() {}, error() {}}});
  await container.store.load();
  const result = container.engine.createMerchant({id: args.id, name: args.name});
  await container.store.close();
  console.log(JSON.stringify({merchant: result.merchant, apiKey: result.apiKey, webhookSecret: result.webhookSecret}, null, 2));
  console.log('\nStore the apiKey now; it cannot be shown again.');
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
