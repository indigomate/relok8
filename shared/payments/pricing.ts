export const RELOK8_PAY_PRICING = Object.freeze({
  code: 'relok8-pay-pl-launch',
  version: 1,
  currency: 'PLN' as const,
  tenantConfirmationMinor: 4_900,
  landlordAllocationMonthlyMinor: 4_900,
  relok8PayBasisPoints: 150,
  propertyManagementMonthlyMinor: 4_900,
  shortTermAllocationBasisPoints: 1_500,
  illustrativeProcessorBasisPoints: 150,
  illustrativeProcessorFixedMinor: 100,
});

const MAX_MINOR_AMOUNT = 100_000_000_00;

export function assertMinorAmount(value: number, label = 'Amount'): void {
  if (!Number.isSafeInteger(value) || value < 0 || value > MAX_MINOR_AMOUNT) {
    throw new Error(`${label} must be a non-negative safe integer in minor currency units`);
  }
}
export function assertBasisPoints(value: number, label = 'Basis points'): void {
  if (!Number.isSafeInteger(value) || value < 0 || value > 10_000) {
    throw new Error(`${label} must be an integer between 0 and 10000`);
  }
}

/** Round half up to the nearest minor unit using integer-safe arithmetic. */
export function amountAtBasisPoints(amountMinor: number, basisPoints: number): number {
  assertMinorAmount(amountMinor);
  assertBasisPoints(basisPoints);
  const product = amountMinor * basisPoints;
  if (!Number.isSafeInteger(product)) throw new Error('Percentage calculation exceeds the safe integer range');
  return Math.floor((product + 5_000) / 10_000);
}

export interface Relok8PayQuote {
  currency: 'PLN';
  rentMinor: number;
  commissionBasisPoints: number;
  commissionMinor: number;
  tenantTotalMinor: number;
  estimatedProcessorExpenseMinor: number;
  estimatedLandlordSettlementMinor: number;
}

export function calculateRelok8PayQuote(rentMinor: number): Relok8PayQuote {
  assertMinorAmount(rentMinor, 'Rent');
  if (rentMinor === 0) throw new Error('Rent must be greater than zero');
  const commissionMinor = amountAtBasisPoints(rentMinor, RELOK8_PAY_PRICING.relok8PayBasisPoints);
  const tenantTotalMinor = rentMinor + commissionMinor;
  assertMinorAmount(tenantTotalMinor, 'Tenant total');
  const estimatedProcessorExpenseMinor = amountAtBasisPoints(
    tenantTotalMinor,
    RELOK8_PAY_PRICING.illustrativeProcessorBasisPoints,
  ) + RELOK8_PAY_PRICING.illustrativeProcessorFixedMinor;
  const estimatedLandlordSettlementMinor = tenantTotalMinor
    - commissionMinor
    - estimatedProcessorExpenseMinor;
  if (estimatedLandlordSettlementMinor < 0) throw new Error('Estimated processor expense exceeds the rent');
  return {
    currency: RELOK8_PAY_PRICING.currency,
    rentMinor,
    commissionBasisPoints: RELOK8_PAY_PRICING.relok8PayBasisPoints,
    commissionMinor,
    tenantTotalMinor,
    estimatedProcessorExpenseMinor,
    estimatedLandlordSettlementMinor,
  };
}

export function calculateLandlordSettlement(
  tenantTotalMinor: number,
  commissionMinor: number,
  actualProcessorExpenseMinor: number,
): number {
  assertMinorAmount(tenantTotalMinor, 'Tenant total');
  assertMinorAmount(commissionMinor, 'Commission');
  assertMinorAmount(actualProcessorExpenseMinor, 'Processor expense');
  const settlement = tenantTotalMinor - commissionMinor - actualProcessorExpenseMinor;
  if (settlement < 0) throw new Error('Deductions exceed the collected amount');
  return settlement;
}
