import test from 'node:test';
import assert from 'node:assert/strict';

// Billing Hub Reference Calculation Engine (mirrors creatiancy-billing-hub-v1/src/lib/calculations.ts)
function toCents(amount) {
  return Math.round(amount * 100);
}
function fromCents(cents) {
  return cents / 100;
}

function billingHubCalculateTotals(input) {
  const { items, discountType, discountValue, vatRate, vatInclusive = false, payments = [] } = input;
  let discountableSubtotalCents = 0;
  let mediaBuyingSubtotalCents = 0;
  let subtotalCents = 0;

  for (const item of items) {
    const qty = Math.max(0, item.quantity);
    const rate = Math.max(0, item.rate);
    const lineTotalCents = Math.round(qty * rate * 100);
    subtotalCents += lineTotalCents;

    const isMediaBuying = item.is_paid_media === true ||
      (item.service_name && (item.service_name.includes('Media Buying') || item.service_name.includes('Media Spend') || item.service_name.includes('Ad Budget')));

    if (isMediaBuying) {
      mediaBuyingSubtotalCents += lineTotalCents;
    } else {
      discountableSubtotalCents += lineTotalCents;
    }
  }

  let discountCents = 0;
  if (discountType === 'fixed') {
    discountCents = Math.min(discountableSubtotalCents, toCents(Math.max(0, discountValue)));
  } else if (discountType === 'percentage') {
    const percentage = Math.min(100, Math.max(0, discountValue));
    discountCents = Math.round((discountableSubtotalCents * percentage) / 100);
  }

  const discountedSubtotalCents = Math.max(0, subtotalCents - discountCents);
  let vatCents = 0;
  let totalPayableCents = discountedSubtotalCents;

  if (vatRate > 0) {
    if (vatInclusive) {
      const vatRateDecimal = vatRate / 100;
      const preTaxCents = discountedSubtotalCents / (1 + vatRateDecimal);
      vatCents = Math.round(discountedSubtotalCents - preTaxCents);
      totalPayableCents = discountedSubtotalCents;
    } else {
      vatCents = Math.round((discountedSubtotalCents * vatRate) / 100);
      totalPayableCents = discountedSubtotalCents + vatCents;
    }
  }

  let paymentsCents = 0;
  for (const p of payments) {
    paymentsCents += toCents(Math.max(0, p.amount));
  }
  const amountDueCents = Math.max(0, totalPayableCents - paymentsCents);

  return {
    subtotal: fromCents(subtotalCents),
    discountableSubtotal: fromCents(discountableSubtotalCents),
    mediaBuyingSubtotal: fromCents(mediaBuyingSubtotalCents),
    discountAmount: fromCents(discountCents),
    vatAmount: fromCents(vatCents),
    totalPayable: fromCents(totalPayableCents),
    amountPaid: fromCents(paymentsCents),
    amountDue: fromCents(amountDueCents)
  };
}

// Admin Document Pricing Engine logic
function calculateDocumentPricing(currency, items, discountType = 'none', discountValue = 0, taxRatePercent = 0, taxInclusive = false) {
  let subtotalCents = 0;
  let discountableSubtotalCents = 0;
  let mediaBuyingSubtotalCents = 0;

  const calculatedItems = (items || []).map((item) => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const unitPrice = Math.max(0, Number(item.unit_price) || 0);
    const lineTotalCents = Math.round(qty * unitPrice * 100);

    subtotalCents += lineTotalCents;

    const desc = item.description || '';
    const isMediaBuying = item.is_paid_media === true ||
      desc.includes('Media Buying') ||
      desc.includes('Media Spend') ||
      desc.includes('Ad Budget');

    if (isMediaBuying) {
      mediaBuyingSubtotalCents += lineTotalCents;
    } else {
      discountableSubtotalCents += lineTotalCents;
    }

    return {
      ...item,
      line_subtotal: fromCents(lineTotalCents),
      calculatedSubtotal: fromCents(lineTotalCents),
    };
  });

  let discountCents = 0;
  if (discountType === 'fixed') {
    discountCents = Math.min(discountableSubtotalCents, toCents(Math.max(0, discountValue)));
  } else if (discountType === 'percentage') {
    const pct = Math.min(100, Math.max(0, discountValue));
    discountCents = Math.round((discountableSubtotalCents * pct) / 100);
  }

  const discountedSubtotalCents = Math.max(0, subtotalCents - discountCents);
  let taxCents = 0;
  let grandTotalCents = discountedSubtotalCents;

  if (taxRatePercent > 0) {
    if (taxInclusive) {
      const taxRateDecimal = taxRatePercent / 100;
      const preTaxCents = discountedSubtotalCents / (1 + taxRateDecimal);
      taxCents = Math.round(discountedSubtotalCents - preTaxCents);
      grandTotalCents = discountedSubtotalCents;
    } else {
      taxCents = Math.round((discountedSubtotalCents * taxRatePercent) / 100);
      grandTotalCents = discountedSubtotalCents + taxCents;
    }
  }

  return {
    currency,
    lineItems: calculatedItems,
    subtotal: fromCents(subtotalCents),
    discountableSubtotal: fromCents(discountableSubtotalCents),
    mediaBuyingSubtotal: fromCents(mediaBuyingSubtotalCents),
    discountTotal: fromCents(discountCents),
    taxableAmount: fromCents(discountedSubtotalCents),
    taxTotal: fromCents(taxCents),
    grandTotal: fromCents(grandTotalCents),
  };
}

test('Financial Parity: Standard Services Project (BDT)', () => {
  const items = [
    { description: 'Custom Web Platform Architecture', quantity: 1, unit_price: 120000, rate: 120000 },
    { description: 'Design Tokens & UI Component Kit', quantity: 2, unit_price: 15000, rate: 15000 }
  ];

  const billingResult = billingHubCalculateTotals({
    items: items.map(it => ({ quantity: it.quantity, rate: it.rate, service_name: it.description })),
    discountType: 'percentage',
    discountValue: 10,
    vatRate: 15,
    vatInclusive: false
  });

  const quoteResult = calculateDocumentPricing(
    'BDT',
    items,
    'percentage',
    10,
    15,
    false
  );

  assert.equal(quoteResult.subtotal, billingResult.subtotal);
  assert.equal(quoteResult.discountTotal, billingResult.discountAmount);
  assert.equal(quoteResult.taxTotal, billingResult.vatAmount);
  assert.equal(quoteResult.grandTotal, billingResult.totalPayable);

  assert.equal(quoteResult.subtotal, 150000);
  assert.equal(quoteResult.discountTotal, 15000);
  assert.equal(quoteResult.taxTotal, 20250);
  assert.equal(quoteResult.grandTotal, 155250);
});

test('Financial Parity: Fixed Discount on International Retainer (USD)', () => {
  const items = [
    { description: 'Quarterly Creative Direction Retainer', quantity: 1, unit_price: 5000, rate: 5000 }
  ];

  const billingResult = billingHubCalculateTotals({
    items: items.map(it => ({ quantity: it.quantity, rate: it.rate })),
    discountType: 'fixed',
    discountValue: 750,
    vatRate: 0,
    vatInclusive: false
  });

  const quoteResult = calculateDocumentPricing(
    'USD',
    items,
    'fixed',
    750,
    0,
    false
  );

  assert.equal(quoteResult.subtotal, billingResult.subtotal);
  assert.equal(quoteResult.discountTotal, billingResult.discountAmount);
  assert.equal(quoteResult.taxTotal, billingResult.vatAmount);
  assert.equal(quoteResult.grandTotal, billingResult.totalPayable);

  assert.equal(quoteResult.subtotal, 5000);
  assert.equal(quoteResult.discountTotal, 750);
  assert.equal(quoteResult.taxTotal, 0);
  assert.equal(quoteResult.grandTotal, 4250);
});

test('Financial Parity: Paid Media Buying Exemption from Discounts', () => {
  const items = [
    { description: 'Campaign Strategy & Production', quantity: 1, unit_price: 4000, rate: 4000, is_paid_media: false },
    { description: 'Google Ads Paid Media Spend', quantity: 1, unit_price: 6000, rate: 6000, is_paid_media: true }
  ];

  const billingResult = billingHubCalculateTotals({
    items: items.map(it => ({ 
      quantity: it.quantity, 
      rate: it.rate, 
      is_paid_media: it.is_paid_media,
      service_name: it.description 
    })),
    discountType: 'percentage',
    discountValue: 20,
    vatRate: 0,
    vatInclusive: false
  });

  const quoteResult = calculateDocumentPricing(
    'USD',
    items,
    'percentage',
    20,
    0,
    false
  );

  assert.equal(quoteResult.subtotal, billingResult.subtotal);
  assert.equal(quoteResult.discountableSubtotal, billingResult.discountableSubtotal);
  assert.equal(quoteResult.mediaBuyingSubtotal, billingResult.mediaBuyingSubtotal);
  assert.equal(quoteResult.discountTotal, billingResult.discountAmount);
  assert.equal(quoteResult.grandTotal, billingResult.totalPayable);

  assert.equal(quoteResult.subtotal, 10000);
  assert.equal(quoteResult.discountableSubtotal, 4000);
  assert.equal(quoteResult.mediaBuyingSubtotal, 6000);
  assert.equal(quoteResult.discountTotal, 800);
  assert.equal(quoteResult.grandTotal, 9200);
});

test('Financial Parity: Inclusive VAT Calculation', () => {
  const items = [
    { description: 'Consultancy Package', quantity: 1, unit_price: 11500, rate: 11500 }
  ];

  const billingResult = billingHubCalculateTotals({
    items: items.map(it => ({ quantity: it.quantity, rate: it.rate })),
    discountType: 'none',
    discountValue: 0,
    vatRate: 15,
    vatInclusive: true
  });

  const quoteResult = calculateDocumentPricing(
    'BDT',
    items,
    'none',
    0,
    15,
    true
  );

  assert.equal(quoteResult.subtotal, billingResult.subtotal);
  assert.equal(quoteResult.taxTotal, billingResult.vatAmount);
  assert.equal(quoteResult.grandTotal, billingResult.totalPayable);
});
