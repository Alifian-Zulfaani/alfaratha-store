// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  calculatePosPricing,
  JAMAAH_DISCOUNT_RATE,
  JAMAAH_MIN_ELIGIBLE_UNITS,
} from '../pricing';

describe('calculatePosPricing', () => {
  it('applies no discount in eceran mode even when quantities exceed the jamaah threshold', () => {
    const res = calculatePosPricing(
      [{ unitPrice: 100_000, quantity: 25, isGrosirFixed: false }],
      'eceran'
    );

    expect(res.totalUnits).toBe(25);
    expect(res.eligibleUnits).toBe(25);
    expect(res.fixedGrosirUnits).toBe(0);
    expect(res.subtotal).toBe(2_500_000);
    expect(res.discountRate).toBe(0);
    expect(res.discount).toBe(0);
    expect(res.grandTotal).toBe(2_500_000);
    expect(res.qualifiesForJamaahDiscount).toBe(false);
  });

  it('requires at least JAMAAH_MIN_ELIGIBLE_UNITS (20) regular units to unlock -20% jamaah discount', () => {
    const belowThreshold = calculatePosPricing(
      [{ unitPrice: 100_000, quantity: JAMAAH_MIN_ELIGIBLE_UNITS - 1 }],
      'jamaah'
    );
    expect(belowThreshold.qualifiesForJamaahDiscount).toBe(false);
    expect(belowThreshold.unitsNeededForJamaah).toBe(1);
    expect(belowThreshold.discount).toBe(0);
    expect(belowThreshold.grandTotal).toBe(1_900_000);

    const atThreshold = calculatePosPricing(
      [{ unitPrice: 100_000, quantity: JAMAAH_MIN_ELIGIBLE_UNITS }],
      'jamaah'
    );
    expect(atThreshold.qualifiesForJamaahDiscount).toBe(true);
    expect(atThreshold.unitsNeededForJamaah).toBe(0);
    expect(atThreshold.discountRate).toBe(JAMAAH_DISCOUNT_RATE);
    expect(atThreshold.discount).toBe(400_000);
    expect(atThreshold.grandTotal).toBe(1_600_000);
  });

  it('excludes isGrosirFixed items from both threshold counting and percentage discounting', () => {
    const mixedUnderThreshold = calculatePosPricing(
      [
        { unitPrice: 50_000, quantity: 19, isGrosirFixed: false },
        { unitPrice: 500_000, quantity: 5, isGrosirFixed: true },
      ],
      'jamaah'
    );
    expect(mixedUnderThreshold.totalUnits).toBe(24);
    expect(mixedUnderThreshold.eligibleUnits).toBe(19);
    expect(mixedUnderThreshold.fixedGrosirUnits).toBe(5);
    expect(mixedUnderThreshold.qualifiesForJamaahDiscount).toBe(false);
    expect(mixedUnderThreshold.unitsNeededForJamaah).toBe(1);
    expect(mixedUnderThreshold.discount).toBe(0);

    const mixedEligible = calculatePosPricing(
      [
        { unitPrice: 50_000, quantity: 20, isGrosirFixed: false },
        { unitPrice: 500_000, quantity: 2, isGrosirFixed: true },
      ],
      'jamaah'
    );
    expect(mixedEligible.qualifiesForJamaahDiscount).toBe(true);
    expect(mixedEligible.eligibleSubtotal).toBe(1_000_000);
    expect(mixedEligible.fixedGrosirSubtotal).toBe(1_000_000);
    expect(mixedEligible.discount).toBe(200_000);
    expect(mixedEligible.grandTotal).toBe(1_800_000);
  });

  it('truncates fractional quantities and clamps negative quantities to zero', () => {
    const res = calculatePosPricing(
      [
        { unitPrice: 75_000, quantity: -3 },
        { unitPrice: 100_000, quantity: 2.9 },
      ],
      'eceran'
    );
    expect(res.totalUnits).toBe(2);
    expect(res.subtotal).toBe(200_000);
    expect(res.grandTotal).toBe(200_000);
  });
});
