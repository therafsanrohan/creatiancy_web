/**
 * Document Pricing Engine
 * Matches Creatiancy Billing Hub financial calculations with 100% precision.
 * Performs safe integer arithmetic in minor currency units (cents/paisa)
 * to eliminate binary floating-point inaccuracies.
 */

import { CurrencyCode, DocumentLineItem, DocumentPaymentMilestone } from '@/types/docs';

export interface PricingCalculationResult {
  currency: CurrencyCode;
  lineItems: Array<DocumentLineItem & { calculatedSubtotal: number }>;
  subtotal: number;
  discountableSubtotal: number;
  mediaBuyingSubtotal: number;
  discountTotal: number;
  taxableAmount: number;
  taxTotal: number;
  grandTotal: number;
}

export function toCents(amount: number): number {
  return Math.round((Number(amount) || 0) * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

export function roundToTwo(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

/**
 * Shared calculation engine aligning Quotations with Billing Hub Invoices.
 * 
 * Rules:
 * 1. Items with is_paid_media or containing "Media Buying" / "Media Spend" / "Ad Budget"
 *    are segregated into non-discountable media buying subtotal.
 * 2. Discounts apply exclusively to the discountable services subtotal.
 * 3. Tax / VAT can be calculated in standard exclusive mode or inclusive mode.
 * 4. All math is performed on integer cents to prevent IEEE 754 precision errors.
 */
export function calculateDocumentPricing(
  currency: CurrencyCode,
  items: DocumentLineItem[],
  discountType: 'none' | 'fixed' | 'percentage' = 'none',
  discountValue: number = 0,
  taxRatePercent: number = 0,
  taxInclusive: boolean = false
): PricingCalculationResult {
  let subtotalCents = 0;
  let discountableSubtotalCents = 0;
  let mediaBuyingSubtotalCents = 0;

  const calculatedItems = (items || []).map((item) => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const unitPrice = Math.max(0, Number(item.unit_price) || 0);
    const lineTotalCents = Math.round(qty * unitPrice * 100);

    subtotalCents += lineTotalCents;

    // Check media buying protection (media buying is exempt from service discounts)
    const desc = item.description || '';
    const isMediaBuying = (item as any).is_paid_media === true ||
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

  // Calculate discount safely on discountable services subtotal
  let discountCents = 0;
  if (discountType === 'fixed') {
    discountCents = Math.min(discountableSubtotalCents, toCents(Math.max(0, discountValue)));
  } else if (discountType === 'percentage') {
    const pct = Math.min(100, Math.max(0, discountValue));
    discountCents = Math.round((discountableSubtotalCents * pct) / 100);
  }

  // Discounted subtotal
  const discountedSubtotalCents = Math.max(0, subtotalCents - discountCents);

  // Calculate VAT / Tax
  let taxCents = 0;
  let grandTotalCents = discountedSubtotalCents;

  if (taxRatePercent > 0) {
    if (taxInclusive) {
      const taxRateDecimal = taxRatePercent / 100;
      const preTaxCents = discountedSubtotalCents / (1 + taxRateDecimal);
      taxCents = Math.round(discountedSubtotalCents - preTaxCents);
      grandTotalCents = discountedSubtotalCents;
    } else {
      // Standard Exclusive Tax (added on top)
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

/**
 * Validates that milestones sum matches grand total exactly to the cent
 */
export function validateMilestonesBalance(
  grandTotal: number,
  milestones: DocumentPaymentMilestone[]
): { valid: boolean; sum: number; discrepancy: number } {
  const targetCents = toCents(grandTotal);
  let sumCents = 0;

  for (const m of milestones) {
    sumCents += toCents(m.amount);
  }

  const discrepancyCents = targetCents - sumCents;

  return {
    valid: discrepancyCents === 0,
    sum: fromCents(sumCents),
    discrepancy: fromCents(discrepancyCents),
  };
}

/**
 * Formats monetary amounts matching Billing Hub conventions
 */
export function formatMoney(amount: number, currency: CurrencyCode): string {
  if (currency === 'BDT') {
    return `৳${Number(amount || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })}`;
  }
  return `$${Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
