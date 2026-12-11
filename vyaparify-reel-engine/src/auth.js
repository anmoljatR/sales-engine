'use strict';

const {AppError} = require('./errors');
const {sha256} = require('./engine/ids');

// API keys are stored only as SHA-256 hashes in the `apiKeys` collection.
// The raw key is shown once, when the merchant is created.
function extractKey(req) {
  const auth = req.get('authorization') || '';
  const bearer = /^Bearer\s+(\S+)$/i.exec(auth);
  if (bearer) return bearer[1];
  return req.get('x-api-key') || null;
}

// Express middleware: resolves the merchant behind the key and attaches
// req.auth = {merchantId, merchantName}. Every merchant-scoped route checks
// that the resource belongs to req.auth.merchantId.
function createAuthMiddleware(store) {
  return function authenticate(req, res, next) {
    try {
      const key = extractKey(req);
      if (!key) throw new AppError(401, 'UNAUTHENTICATED', 'Missing API key. Use Authorization: Bearer <key>.');
      const record = store.get('apiKeys', sha256(key));
      if (!record) throw new AppError(401, 'UNAUTHENTICATED', 'Invalid API key.');
      const merchant = store.get('merchants', record.merchantId);
      if (!merchant || merchant.status !== 'active') {
        throw new AppError(403, 'MERCHANT_DISABLED', 'Merchant account is not active.');
      }
      req.auth = {merchantId: merchant.id, merchantName: merchant.name};
      next();
    } catch (err) {
      next(err);
    }
  };
}

function assertMerchantAccess(auth, merchantId) {
  if (!auth || auth.merchantId !== merchantId) {
    throw new AppError(403, 'FORBIDDEN', 'This API key cannot access that merchant.');
  }
}

module.exports = {createAuthMiddleware, assertMerchantAccess, extractKey};
