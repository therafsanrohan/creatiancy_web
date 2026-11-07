import { describe, it } from 'node:test';
import assert from 'node:assert';
import crypto from 'crypto';

function toMinorUnits(amount) {
  return BigInt(Math.round(amount * 100));
}

function fromMinorUnits(minor) {
  return Number(minor) / 100;
}

function roundDiv(numerator, denominator) {
  return (numerator + denominator / BigInt(2)) / denominator;
}

function calculateDocumentPricing(currency, items, documentDiscountPercent = 0, taxRatePercent = 0) {
  let subtotalMinor = BigInt(0);
  let lineDiscountsMinor = BigInt(0);

  const calculatedItems = items.map((item) => {
    const qtyMinor = toMinorUnits(item.quantity);
    const priceMinor = toMinorUnits(item.unit_price);
    const rawSubtotalMinor = roundDiv(qtyMinor * priceMinor, BigInt(100));

    let itemDiscountMinor = BigInt(0);
    if (item.discount_type === 'percentage' && item.discount_value) {
      itemDiscountMinor = roundDiv(rawSubtotalMinor * BigInt(Math.round(item.discount_value * 100)), BigInt(10000));
    } else if (item.discount_type === 'fixed' && item.discount_value) {
      itemDiscountMinor = toMinorUnits(item.discount_value);
    }

    if (itemDiscountMinor > rawSubtotalMinor) {
      itemDiscountMinor = rawSubtotalMinor;
    }

    const netLineMinor = rawSubtotalMinor - itemDiscountMinor;
    subtotalMinor += rawSubtotalMinor;
    lineDiscountsMinor += itemDiscountMinor;

    return {
      ...item,
      line_subtotal: fromMinorUnits(netLineMinor),
      calculatedSubtotal: fromMinorUnits(netLineMinor),
    };
  });

  let overallDiscountMinor = BigInt(0);
  if (documentDiscountPercent > 0) {
    const currentNet = subtotalMinor - lineDiscountsMinor;
    overallDiscountMinor = roundDiv(currentNet * BigInt(Math.round(documentDiscountPercent * 100)), BigInt(10000));
  }

  const totalDiscountMinor = lineDiscountsMinor + overallDiscountMinor;
  const taxableAmountMinor = subtotalMinor > totalDiscountMinor ? subtotalMinor - totalDiscountMinor : BigInt(0);

  let taxMinor = BigInt(0);
  if (taxRatePercent > 0) {
    taxMinor = roundDiv(taxableAmountMinor * BigInt(Math.round(taxRatePercent * 100)), BigInt(10000));
  }

  const grandTotalMinor = taxableAmountMinor + taxMinor;

  return {
    currency,
    lineItems: calculatedItems,
    subtotal: fromMinorUnits(subtotalMinor),
    discountTotal: fromMinorUnits(totalDiscountMinor),
    taxableAmount: fromMinorUnits(taxableAmountMinor),
    taxTotal: fromMinorUnits(taxMinor),
    grandTotal: fromMinorUnits(grandTotalMinor),
  };
}

function formatMoney(amount, currency) {
  if (currency === 'BDT') {
    return `৳${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function validateMilestonesSum(milestones, grandTotal) {
  if (!milestones.length) return { isValid: true, discrepancy: 0 };
  const totalMilestonesMinor = milestones.reduce((acc, m) => acc + toMinorUnits(m.amount), BigInt(0));
  const grandTotalMinor = toMinorUnits(grandTotal);
  const diff = grandTotalMinor - totalMilestonesMinor;
  return {
    isValid: diff === BigInt(0),
    discrepancy: fromMinorUnits(diff),
  };
}

function generateSecureBearerToken() {
  return crypto.randomBytes(32).toString('base64url');
}

function hashBearerToken(token) {
  return crypto.createHash('sha256').update(token.trim()).digest('hex');
}

function secureHashCompare(hashA, hashB) {
  try {
    const bufA = Buffer.from(hashA, 'hex');
    const bufB = Buffer.from(hashB, 'hex');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

function computeDocumentContentHash(payload) {
  const serialized = JSON.stringify(payload, Object.keys(payload).sort());
  return crypto.createHash('sha256').update(serialized).digest('hex');
}

describe('Pricing Engine Decimal-Safe Tests', () => {
  it('accurately calculates line totals, discounts, and taxes without floating point inaccuracies', () => {
    const items = [
      {
        description: 'Brand Identity Design',
        unit: 'package',
        quantity: 1,
        unit_price: 1500.00,
        discount_type: 'fixed',
        discount_value: 100.00,
        sort_order: 1,
        line_subtotal: 0,
      },
      {
        description: 'Web Application Development',
        unit: 'hours',
        quantity: 10.5,
        unit_price: 50.00,
        discount_type: 'percentage',
        discount_value: 10,
        sort_order: 2,
        line_subtotal: 0,
      },
    ];

    const result = calculateDocumentPricing('USD', items, 0, 5);

    assert.strictEqual(result.subtotal, 2025.00);
    assert.strictEqual(result.discountTotal, 152.50);
    assert.strictEqual(result.taxableAmount, 1872.50);
    assert.strictEqual(result.taxTotal, 93.63);
    assert.strictEqual(result.grandTotal, 1966.13);
  });

  it('validates milestones sum matching grand total exactly', () => {
    const milestones = [
      { label: 'Deposit', percentage: 50, amount: 500.00, due_condition: 'Upon signing', sort_order: 1 },
      { label: 'Final Delivery', percentage: 50, amount: 500.00, due_condition: 'Upon launch', sort_order: 2 },
    ];

    const validCheck = validateMilestonesSum(milestones, 1000.00);
    assert.strictEqual(validCheck.isValid, true);
    assert.strictEqual(validCheck.discrepancy, 0);

    const invalidCheck = validateMilestonesSum(milestones, 1000.05);
    assert.strictEqual(invalidCheck.isValid, false);
    assert.strictEqual(invalidCheck.discrepancy, 0.05);
  });

  it('formats BDT and USD currencies correctly', () => {
    assert.strictEqual(formatMoney(50000, 'BDT'), '৳50,000.00');
    assert.strictEqual(formatMoney(1250.75, 'USD'), '$1,250.75');
  });
});

describe('Security & Cryptography Engine Tests', () => {
  it('generates high-entropy base64url bearer token', () => {
    const token1 = generateSecureBearerToken();
    const token2 = generateSecureBearerToken();
    assert.notStrictEqual(token1, token2);
    assert.ok(token1.length >= 40);
  });

  it('verifies SHA-256 token hashing and timing-safe comparison', () => {
    const rawToken = generateSecureBearerToken();
    const hash = hashBearerToken(rawToken);

    assert.strictEqual(hash.length, 64);
    assert.strictEqual(secureHashCompare(hash, hash), true);
    assert.strictEqual(secureHashCompare(hash, hashBearerToken('other-token')), false);
  });

  it('generates deterministic SHA-256 document content integrity hash', () => {
    const payloadA = { number: 'BD-QT-2026-0001', title: 'Scope', total: 1000 };
    const payloadB = { total: 1000, number: 'BD-QT-2026-0001', title: 'Scope' };

    const hashA = computeDocumentContentHash(payloadA);
    const hashB = computeDocumentContentHash(payloadB);

    assert.strictEqual(hashA, hashB);
  });
});
