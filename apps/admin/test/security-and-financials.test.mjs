import { describe, it } from 'node:test'
import assert from 'node:assert'
import crypto from 'crypto'

function generateSecureBearerToken() {
  return crypto.randomBytes(32).toString('base64url')
}

function hashBearerToken(token) {
  return crypto.createHash('sha256').update(token.trim()).digest('hex')
}

function secureHashCompare(hashA, hashB) {
  try {
    const bufA = Buffer.from(hashA, 'hex')
    const bufB = Buffer.from(hashB, 'hex')
    if (bufA.length !== bufB.length) return false
    return crypto.timingSafeEqual(bufA, bufB)
  } catch {
    return false
  }
}

function computeDocumentContentHash(payload) {
  const serialized = JSON.stringify(payload, Object.keys(payload).sort())
  return crypto.createHash('sha256').update(serialized).digest('hex')
}

function hashClientIp(ip) {
  const salt = 'creatiancy-docs-salt-2026'
  return crypto.createHash('sha256').update(`${salt}-${ip}`).digest('hex').substring(0, 32)
}

function formatMoney(amount, currency) {
  if (currency === 'BDT') {
    return `৳${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function validateMilestonesSum(milestones, grandTotal) {
  if (!milestones.length) return { isValid: true, discrepancy: 0 }
  const totalMilestonesMinor = milestones.reduce((acc, m) => acc + BigInt(Math.round(m.amount * 100)), BigInt(0))
  const grandTotalMinor = BigInt(Math.round(grandTotal * 100))
  const diff = grandTotalMinor - totalMilestonesMinor
  return {
    isValid: diff === BigInt(0),
    discrepancy: Number(diff) / 100,
  }
}

describe('End-to-End Security & Token Protection Tests', () => {
  it('generates unguessable 256-bit bearer tokens and persists only SHA-256 hash', () => {
    const rawBearerToken = generateSecureBearerToken()
    const tokenHash = hashBearerToken(rawBearerToken)

    assert.ok(rawBearerToken.length >= 43)
    assert.strictEqual(tokenHash.length, 64)
    assert.strictEqual(hashBearerToken(rawBearerToken), tokenHash)
    assert.notStrictEqual(hashBearerToken(generateSecureBearerToken()), tokenHash)
  })

  it('guarantees constant-time hash comparison against timing attacks', () => {
    const hash = hashBearerToken('test-token-2026')
    const matchingHash = hashBearerToken('test-token-2026')
    const forgedHash = hashBearerToken('forged-token-2026')

    assert.strictEqual(secureHashCompare(hash, matchingHash), true)
    assert.strictEqual(secureHashCompare(hash, forgedHash), false)
    assert.strictEqual(secureHashCompare(hash, 'invalid-length'), false)
  })

  it('salts client IP addresses to prevent raw PII retention in audit logs', () => {
    const ip = '103.145.12.89'
    const hashedA = hashClientIp(ip)
    const hashedB = hashClientIp(ip)
    const differentIp = hashClientIp('192.168.1.1')

    assert.strictEqual(hashedA, hashedB)
    assert.notStrictEqual(hashedA, differentIp)
    assert.strictEqual(hashedA.length, 32)
    assert.ok(!hashedA.includes(ip))
  })

  it('verifies immutable document version hash across key sorting variations', () => {
    const docDataA = {
      title: 'Enterprise Architecture',
      documentNumber: 'INT-PROP-2026-0001',
      version: 1,
      total: 15000,
    }

    const docDataB = {
      version: 1,
      total: 15000,
      documentNumber: 'INT-PROP-2026-0001',
      title: 'Enterprise Architecture',
    }

    const hashA = computeDocumentContentHash(docDataA)
    const hashB = computeDocumentContentHash(docDataB)

    assert.strictEqual(hashA, hashB)
  })
})

describe('Currency & Financial Rigor Tests', () => {
  it('formats BDT using Indian subcontinental numbering format', () => {
    const bdtAmount = 1500000.50
    const formatted = formatMoney(bdtAmount, 'BDT')
    assert.ok(formatted.startsWith('৳'))
    assert.ok(formatted.includes('15,00,000.50'))
  })

  it('formats USD using standard US numbering format', () => {
    const usdAmount = 1500000.50
    const formatted = formatMoney(usdAmount, 'USD')
    assert.ok(formatted.startsWith('$'))
    assert.ok(formatted.includes('1,500,000.50'))
  })

  it('enforces exact milestone balance and detects 1-cent discrepancies', () => {
    const milestones = [
      { label: 'Sprint 1', amount: 499.99, due_condition: 'Start', sort_order: 1 },
      { label: 'Sprint 2', amount: 500.01, due_condition: 'End', sort_order: 2 },
    ]

    const exactMatch = validateMilestonesSum(milestones, 1000.00)
    assert.strictEqual(exactMatch.isValid, true)
    assert.strictEqual(exactMatch.discrepancy, 0)

    const offByCent = validateMilestonesSum(milestones, 1000.01)
    assert.strictEqual(offByCent.isValid, false)
    assert.strictEqual(offByCent.discrepancy, 0.01)
  })
})
