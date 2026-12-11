'use strict';

const LEVELS = {debug: 10, info: 20, warn: 30, error: 40, silent: 100};

// Minimal JSON-line logger. Swap for pino in production if preferred.
function createLogger({level = 'info', sink = console} = {}) {
  const threshold = LEVELS[level] ?? LEVELS.info;
  const emit = (lvl, msg, fields) => {
    if (LEVELS[lvl] < threshold) return;
    const line = JSON.stringify({time: new Date().toISOString(), level: lvl, msg, ...fields});
    if (lvl === 'error') sink.error(line);
    else sink.log(line);
  };
  return {
    debug: (msg, f) => emit('debug', msg, f),
    info: (msg, f) => emit('info', msg, f),
    warn: (msg, f) => emit('warn', msg, f),
    error: (msg, f) => emit('error', msg, f),
  };
}

module.exports = { createLogger };
