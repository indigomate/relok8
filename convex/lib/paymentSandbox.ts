export type PaymentExecutionMode = 'disabled' | 'mock' | 'stripe_test';

export function paymentExecutionMode(raw = process.env.PAYMENTS_EXECUTION_MODE): PaymentExecutionMode {
  if (raw === 'mock' || raw === 'stripe_test') return raw;
  return 'disabled';
}

export function requireMockPaymentSandbox(): void {
  if (paymentExecutionMode() !== 'mock') {
    throw new Error('Payment sandbox is disabled. No funds have been charged, held, captured, transferred, or refunded.');
  }
}

export function deterministicMockReference(prefix: string, value: string): string {
  let hash = 2_166_136_261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return `${prefix}_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export function parseBillingPeriod(period: string): { start: string; end: string; dueDate: string } {
  const match = /^(\d{4})-(\d{2})$/.exec(period);
  if (!match) throw new Error('Billing period must use YYYY-MM');
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 2020 || year > 2200 || month < 1 || month > 12) throw new Error('Invalid billing period');
  const finalDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthValue = String(month).padStart(2, '0');
  return {
    start: `${year}-${monthValue}-01`,
    end: `${year}-${monthValue}-${String(finalDay).padStart(2, '0')}`,
    dueDate: `${year}-${monthValue}-01`,
  };
}
