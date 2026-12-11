'use strict';

// Error taxonomy used by the API layer (AppError -> HTTP status) and by the
// worker (retryable vs permanent decides whether a job is retried).

class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// Failure that will not succeed on retry (bad asset, unsupported media, licence missing).
class PermanentError extends Error {
  constructor(message, code = 'PERMANENT_FAILURE') {
    super(message);
    this.name = 'PermanentError';
    this.code = code;
    this.retryable = false;
  }
}

// Failure that may succeed on retry (network blip, browser crash, timeout).
class TransientError extends Error {
  constructor(message, code = 'TRANSIENT_FAILURE') {
    super(message);
    this.name = 'TransientError';
    this.code = code;
    this.retryable = true;
  }
}

function isRetryable(err) {
  if (!err) return false;
  if (err.retryable === false) return false;
  return true; // unknown errors are treated as transient
}

module.exports = { AppError, PermanentError, TransientError, isRetryable };
