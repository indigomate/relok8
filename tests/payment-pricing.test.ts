import { describe, expect, test } from 'vitest';
import {
  amountAtBasisPoints,
  calculateRelok8PayQuote,
} from '../shared/payments/pricing';

describe('Relok8 Pay integer pricing', () => {
  test.each([
    [100_000, 1_500, 101_500, 1_623, 98_377],
    [150_000, 2_250, 152_250, 2_384, 147_616],
    [200_000, 3_000, 203_000, 3_145, 196_855],
  ])('matches the approved fixture for %i grosze', (rent, fee, total, processor, settlement) => {
    expect(calculateRelok8PayQuote(rent)).toMatchObject({
      rentMinor: rent,
      commissionMinor: fee,
      tenantTotalMinor: total,
      estimatedProcessorExpenseMinor: processor,
      estimatedLandlordSettlementMinor: settlement,
    });
  });

  test('rounds half up and rejects invalid monetary input', () => {
    expect(amountAtBasisPoints(100, 150)).toBe(2);
    expect(() => calculateRelok8PayQuote(0)).toThrow('greater than zero');
    expect(() => calculateRelok8PayQuote(10.5)).toThrow('safe integer');
    expect(() => amountAtBasisPoints(100, 10_001)).toThrow('between 0 and 10000');
  });
});
