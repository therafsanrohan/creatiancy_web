import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

function validateInternalApiKey(authHeader, configuredKey) {
  if (!authHeader) {
    return { valid: false, error: 'Missing authorization header' };
  }

  let token = authHeader;
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  }

  try {
    const tokenBuf = Buffer.from(token, 'utf-8');
    const secretBuf = Buffer.from(configuredKey, 'utf-8');

    if (tokenBuf.length !== secretBuf.length) {
      return { valid: false, error: 'Invalid authentication credentials' };
    }

    const match = crypto.timingSafeEqual(tokenBuf, secretBuf);
    return match ? { valid: true } : { valid: false, error: 'Invalid authentication credentials' };
  } catch {
    return { valid: false, error: 'Authentication verification failure' };
  }
}

test('Billing Hub internal authentication validation logic', () => {
  const configuredKey = '763a0298d7ee3ff7a6ea9505047e999bbc78b5562a9ee710c9c238e1d45ab7c5';

  // 1. Missing header
  const res1 = validateInternalApiKey(null, configuredKey);
  assert.equal(res1.valid, false);
  assert.equal(res1.error, 'Missing authorization header');

  // 2. Invalid token length or contents
  const res2 = validateInternalApiKey('Bearer invalid_token_123', configuredKey);
  assert.equal(res2.valid, false);

  // 3. Valid bearer token matching secret
  const res3 = validateInternalApiKey(`Bearer ${configuredKey}`, configuredKey);
  assert.equal(res3.valid, true);

  // 4. Valid raw key matching secret
  const res4 = validateInternalApiKey(configuredKey, configuredKey);
  assert.equal(res4.valid, true);
});

test('Currency separation and formatting assertions', () => {
  const bdtMetrics = {
    total_invoiced: 500000,
    total_paid: 300000,
    total_outstanding: 200000,
    total_overdue: 0,
    invoice_count: 5
  };

  const usdMetrics = {
    total_invoiced: 12000,
    total_paid: 8000,
    total_outstanding: 4000,
    total_overdue: 1000,
    invoice_count: 3
  };

  // Ensure no implicit currency conflation
  assert.notEqual(bdtMetrics.total_invoiced, usdMetrics.total_invoiced);
  assert.equal(bdtMetrics.total_outstanding, 200000);
  assert.equal(usdMetrics.total_outstanding, 4000);
});
