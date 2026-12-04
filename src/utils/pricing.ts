import { PricingMode } from '../types';

export const JAMAAH_MIN_ELIGIBLE_UNITS = 20;
export const JAMAAH_DISCOUNT_RATE = 0.2;

export interface PricingLineItem {
  unitPrice: number;
  quantity: number;
  isGrosirFixed?: boolean;
}

export interface PosPricingSummary {
  totalUnits: number;
  eligibleUnits: number;
  fixedGrosirUnits: number;
  subtotal: number;
  eligibleSubtotal: number;
  fixedGrosirSubtotal: number;
  discountRate: number;
  discount: number;
  grandTotal: number;
  qualifiesForJamaahDiscount: boolean;
  unitsNeededForJamaah: number;
}

/**
 * Shared POS checkout calculator matching PostgreSQL `process_pos_checkout` rules:
 * - Pre-discounted wholesale/bulk variants (`isGrosirFixed`) keep their fixed price without double discount.
 * - Jamaah discount (-20%) activates only when eligible regular items total >= 20 units.
 */
export function calculatePosPricing(
  items: readonly PricingLineItem[],
  pricingMode: PricingMode
): PosPricingSummary {
  let totalUnits = 0;
  let eligibleUnits = 0;
  let fixedGrosirUnits = 0;
  let subtotal = 0;
  let eligibleSubtotal = 0;
  let fixedGrosirSubtotal = 0;

  for (const item of items) {
    const qty = Math.max(0, Math.trunc(item.quantity));
    const lineTotal = item.unitPrice * qty;
    totalUnits += qty;
    subtotal += lineTotal;

    if (item.isGrosirFixed) {
      fixedGrosirUnits += qty;
      fixedGrosirSubtotal += lineTotal;
    } else {
      eligibleUnits += qty;
      eligibleSubtotal += lineTotal;
    }
  }

  const qualifiesForJamaahDiscount =
    pricingMode === 'jamaah' && eligibleUnits >= JAMAAH_MIN_ELIGIBLE_UNITS;
  const discountRate = qualifiesForJamaahDiscount ? JAMAAH_DISCOUNT_RATE : 0;
  const discount = Math.round(eligibleSubtotal * discountRate);
  const grandTotal = Math.max(0, subtotal - discount);
  const unitsNeededForJamaah = Math.max(0, JAMAAH_MIN_ELIGIBLE_UNITS - eligibleUnits);

  return {
    totalUnits,
    eligibleUnits,
    fixedGrosirUnits,
    subtotal,
    eligibleSubtotal,
    fixedGrosirSubtotal,
    discountRate,
    discount,
    grandTotal,
    qualifiesForJamaahDiscount,
    unitsNeededForJamaah,
  };
}
