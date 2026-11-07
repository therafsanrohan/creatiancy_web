/**
 * Creatiancy Docs - Security, Token & Cryptographic Service
 * Handles high-entropy bearer token generation, constant-time verification,
 * document hashing for version freezing, and privacy-conscious IP/User-Agent hashing.
 */

import crypto from 'crypto';

/**
 * Generates a cryptographically secure, high-entropy bearer token (256 bits).
 * This raw token is returned once to the admin or client and NEVER stored in plaintext.
 */
export function generateSecureBearerToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

/**
 * Computes a SHA-256 hash of a bearer token for safe database persistence and lookup.
 */
export function hashBearerToken(token: string): string {
  return crypto.createHash('sha256').update(token.trim()).digest('hex');
}

/**
 * Timing-safe comparison of token hashes to guard against timing attacks.
 */
export function secureHashCompare(hashA: string, hashB: string): boolean {
  try {
    const bufA = Buffer.from(hashA, 'hex');
    const bufB = Buffer.from(hashB, 'hex');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

/**
 * Computes an immutable SHA-256 integrity hash of document content & snapshots.
 * Used to verify that published versions and signed documents have not been modified.
 */
export function computeDocumentContentHash(payload: Record<string, unknown>): string {
  const serialized = JSON.stringify(payload, Object.keys(payload).sort());
  return crypto.createHash('sha256').update(serialized).digest('hex');
}

/**
 * Privacy-conscious IP address hashing.
 * Salted with a daily or system key so raw IP addresses are never retained.
 */
export function hashClientIp(ip: string): string {
  const salt = process.env.DOC_IP_SALT || 'creatiancy-docs-salt-2026';
  return crypto.createHash('sha256').update(`${salt}-${ip}`).digest('hex').substring(0, 32);
}

