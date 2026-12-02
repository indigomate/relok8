import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { convexTest } from 'convex-test';
import schema from '../convex/schema';
import { api } from '../convex/_generated/api';
import { paymentExecutionMode } from '../convex/lib/paymentSandbox';

const modules = import.meta.glob('../convex/**/*.{ts,js}');
const identity = (subject: string) => ({
  subject,
  issuer: 'https://clerk.example.test',
  email: `${subject}@example.test`,
  emailVerified: true,
});

async function setupTenancy() {
  const t = convexTest(schema, modules);
  const now = Date.now();
  const propertyId = await t.run((ctx) => ctx.db.insert('properties', {
    publicRef: 'R8-MOCK-001',
    kind: 'rental_unit',
    countryCode: 'PL',
    city: 'Lublin',
    addressLine1: 'Synthetic Test Street 1',
    addressFingerprint: 'mock-test-street-1',
    status: 'active',
    verificationStatus: 'verified',
    createdBy: 'landlord',
    createdAt: now,
    updatedAt: now,
  }));
  const tenancyId = await t.run((ctx) => ctx.db.insert('tenancies', {
    propertyId,
    status: 'current',
    startDate: '2027-01-01',
    endDate: '2027-12-31',
    rentMinor: 150_000,
    depositMinor: 150_000,
    currency: 'PLN',
    createdAt: now,
    updatedAt: now,
  }));
  await t.run(async (ctx) => {
    await ctx.db.insert('tenancyParties', {
      tenancyId, userId: 'tenant', role: 'tenant', status: 'active', validFrom: now, createdAt: now,
    });
    await ctx.db.insert('tenancyParties', {
      tenancyId, userId: 'landlord', role: 'landlord', status: 'active', validFrom: now, createdAt: now,
    });
  });
  return {
    t,
    tenancyId,
    tenant: t.withIdentity(identity('tenant')),
    landlord: t.withIdentity(identity('landlord')),
    stranger: t.withIdentity(identity('stranger')),
  };
}

describe('deterministic payment sandbox', () => {
  beforeEach(() => vi.stubEnv('PAYMENTS_EXECUTION_MODE', 'mock'));
  afterEach(() => vi.unstubAllEnvs());

  test('fails closed for missing, unknown, and live-looking modes', async () => {
    expect(paymentExecutionMode('')).toBe('disabled');
    expect(paymentExecutionMode('stripe_live')).toBe('disabled');
    expect(paymentExecutionMode('anything')).toBe('disabled');
    vi.stubEnv('PAYMENTS_EXECUTION_MODE', 'stripe_live');
    const { tenant, tenancyId } = await setupTenancy();
    await expect(tenant.mutation(api.payments.acceptMockRelok8PayAgreement, {
      tenancyId, termsVersion: 'mock-terms-v1',
    })).rejects.toThrow('sandbox is disabled');
  });

  test('requires both tenancy parties to accept and blocks unrelated users', async () => {
    const { tenant, landlord, stranger, tenancyId } = await setupTenancy();
    await expect(stranger.mutation(api.payments.acceptMockRelok8PayAgreement, {
      tenancyId, termsVersion: 'mock-terms-v1',
    })).rejects.toThrow('Forbidden');
    await tenant.mutation(api.payments.acceptMockRelok8PayAgreement, {
      tenancyId, termsVersion: 'mock-terms-v1',
    });
    await expect(tenant.mutation(api.payments.createMockRentCheckout, {
      tenancyId, billingPeriod: '2027-01', outcome: 'succeeded',
    })).rejects.toThrow('Both tenant and landlord');
    const accepted = await landlord.mutation(api.payments.acceptMockRelok8PayAgreement, {
      tenancyId, termsVersion: 'mock-terms-v1',
    });
    expect(accepted).toMatchObject({ status: 'active', duplicate: false });
  });

  test('creates an idempotent reconciled success with a balanced mock ledger', async () => {
    const { t, tenant, landlord, stranger, tenancyId } = await setupTenancy();
    await tenant.mutation(api.payments.acceptMockRelok8PayAgreement, { tenancyId, termsVersion: 'mock-terms-v1' });
    await landlord.mutation(api.payments.acceptMockRelok8PayAgreement, { tenancyId, termsVersion: 'mock-terms-v1' });
    const first = await tenant.mutation(api.payments.createMockRentCheckout, {
      tenancyId, billingPeriod: '2027-01', outcome: 'succeeded',
    });
    expect(first).toMatchObject({ status: 'paid', totalMinor: 152_250, duplicate: false, usesRealFunds: false });
    const duplicate = await tenant.mutation(api.payments.createMockRentCheckout, {
      tenancyId, billingPeriod: '2027-01', outcome: 'failed',
    });
    expect(duplicate).toMatchObject({ obligationId: first.obligationId, status: 'paid', duplicate: true });

    const records = await t.run(async (ctx) => ({
      obligations: await ctx.db.query('rentalObligations').collect(),
      attempts: await ctx.db.query('paymentAttempts').collect(),
      events: await ctx.db.query('providerEvents').collect(),
      ledger: await ctx.db.query('ledgerEntries').collect(),
      settlements: await ctx.db.query('settlementRecords').collect(),
      reconciliations: await ctx.db.query('reconciliationRecords').collect(),
    }));
    expect(records.obligations).toHaveLength(1);
    expect(records.attempts).toHaveLength(1);
    expect(records.events).toHaveLength(1);
    expect(records.settlements[0]).toMatchObject({
      grossRentMinor: 150_000,
      platformFeeMinor: 2_250,
      processorExpenseMinor: 2_384,
      settlementMinor: 147_616,
      status: 'funds_available',
    });
    expect(records.reconciliations[0]).toMatchObject({ status: 'matched', issues: [] });
    const debits = records.ledger.filter((entry) => entry.direction === 'debit').reduce((sum, entry) => sum + entry.amountMinor, 0);
    const credits = records.ledger.filter((entry) => entry.direction === 'credit').reduce((sum, entry) => sum + entry.amountMinor, 0);
    expect(debits).toBe(152_250);
    expect(credits).toBe(debits);

    expect(await tenant.query(api.payments.listMySandboxActivity, {})).toMatchObject({
      obligations: [{ status: 'paid' }], settlements: [], usesRealFunds: false,
    });
    expect(await landlord.query(api.payments.listMySandboxActivity, {})).toMatchObject({
      obligations: [], settlements: [{ settlementMinor: 147_616 }], usesRealFunds: false,
    });
    expect(await stranger.query(api.payments.listMySandboxActivity, {})).toMatchObject({ obligations: [], settlements: [] });
  });

  test('records failed attempts without fabricating settlement or reconciliation', async () => {
    const { t, tenant, landlord, tenancyId } = await setupTenancy();
    await tenant.mutation(api.payments.acceptMockRelok8PayAgreement, { tenancyId, termsVersion: 'mock-terms-v1' });
    await landlord.mutation(api.payments.acceptMockRelok8PayAgreement, { tenancyId, termsVersion: 'mock-terms-v1' });
    const result = await tenant.mutation(api.payments.createMockRentCheckout, {
      tenancyId, billingPeriod: '2027-02', outcome: 'failed',
    });
    expect(result).toMatchObject({ status: 'failed', usesRealFunds: false });
    const counts = await t.run(async (ctx) => ({
      settlements: (await ctx.db.query('settlementRecords').collect()).length,
      reconciliations: (await ctx.db.query('reconciliationRecords').collect()).length,
      ledger: (await ctx.db.query('ledgerEntries').collect()).length,
    }));
    expect(counts).toEqual({ settlements: 0, reconciliations: 0, ledger: 0 });
  });

  test('does not invent proration outside a complete tenancy month', async () => {
    const { tenant, landlord, tenancyId } = await setupTenancy();
    await tenant.mutation(api.payments.acceptMockRelok8PayAgreement, { tenancyId, termsVersion: 'mock-terms-v1' });
    await landlord.mutation(api.payments.acceptMockRelok8PayAgreement, { tenancyId, termsVersion: 'mock-terms-v1' });
    await expect(tenant.mutation(api.payments.createMockRentCheckout, {
      tenancyId, billingPeriod: '2028-01', outcome: 'succeeded',
    })).rejects.toThrow('fully inside');
  });
});
