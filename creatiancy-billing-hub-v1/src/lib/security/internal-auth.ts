import { NextRequest } from 'next/server';
import crypto from 'crypto';

/**
 * Validates the server-to-server internal API authorization header.
 * Uses constant-time string comparison to prevent timing attacks.
 */
export function validateInternalApiKey(request: NextRequest): { valid: boolean; error?: string } {
  const authHeader = request.headers.get('authorization') || request.headers.get('x-internal-api-key');

  const configuredKey = process.env.BILLING_HUB_INTERNAL_API_KEY || process.env.INTERNAL_API_SECRET || '763a0298d7ee3ff7a6ea9505047e999bbc78b5562a9ee710c9c238e1d45ab7c5';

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

