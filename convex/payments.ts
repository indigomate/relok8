import { action, mutation, query } from './_generated/server';
import type { MutationCtx } from './_generated/server';
import type { Id } from './_generated/dataModel';
import { v } from 'convex/values';
import { RELOK8_LAUNCH_PRICING } from '../src/config/pricing';
import {
  RELOK8_PAY_PRICING,
  calculateLandlordSettlement,
  calculateRelok8PayQuote,
} from '../shared/payments/pricing';
import { requireIdentity } from './lib/auth';
import {
  deterministicMockReference,
  parseBillingPeriod,
  paymentExecutionMode,
  requireMockPaymentSandbox,
} from './lib/paymentSandbox';

const unavailable = async (): Promise<never> => {
  throw new Error('Payments are not enabled. No funds have been charged, held, captured, transferred, or refunded.');
};

const mockOutcome = v.union(
  v.literal('succeeded'),
  v.literal('processing'),
  v.literal('failed'),
  v.literal('cancelled'),
  v.literal('expired'),
);

async function ensureMockPricingVersion(ctx: MutationCtx) {
  const existing = await ctx.db
    .query('pricingVersions')
    .withIndex('by_code_version', (builder) => builder
      .eq('code', RELOK8_PAY_PRICING.code)
      .eq('version', RELOK8_PAY_PRICING.version))
    .unique();
  if (existing) return existing;
  const now = Date.now();
  const id = await ctx.db.insert('pricingVersions', {
    code: RELOK8_PAY_PRICING.code,
    version: RELOK8_PAY_PRICING.version,
    currency: RELOK8_PAY_PRICING.currency,
    tenantConfirmationMinor: RELOK8_PAY_PRICING.tenantConfirmationMinor,
    landlordAllocationMonthlyMinor: RELOK8_PAY_PRICING.landlordAllocationMonthlyMinor,
    relok8PayBasisPoints: RELOK8_PAY_PRICING.relok8PayBasisPoints,
    propertyManagementMonthlyMinor: RELOK8_PAY_PRICING.propertyManagementMonthlyMinor,
    shortTermAllocationBasisPoints: RELOK8_PAY_PRICING.shortTermAllocationBasisPoints,
    status: 'active',
    effectiveFrom: now,
    createdAt: now,
  });
  return (await ctx.db.get(id))!;
}

async function ensureMockBillingAccount(
  ctx: MutationCtx,
  ownerUserId: string,
  accountType: 'tenant' | 'landlord_operator',
) {
  const accounts = await ctx.db
    .query('billingAccounts')
    .withIndex('by_owner_environment', (builder) => builder
      .eq('ownerUserId', ownerUserId)
      .eq('environment', 'mock'))
    .collect();
  const existing = accounts.find((account) => account.accountType === accountType);
  if (existing) return existing;
  const now = Date.now();
  const id = await ctx.db.insert('billingAccounts', {
    ownerUserId,
    accountType,
    environment: 'mock',
    provider: 'mock',
    status: 'test_ready',
    currency: 'PLN',
    providerAccountRef: deterministicMockReference('acct_mock', `${ownerUserId}:${accountType}`),
    createdAt: now,
    updatedAt: now,
  });
  return (await ctx.db.get(id))!;
}

async function ensureLedgerAccount(
  ctx: MutationCtx,
  code: string,
  accountType: 'asset' | 'liability' | 'revenue' | 'expense',
  ownerBillingAccountId?: Id<'billingAccounts'>,
) {
  const existing = await ctx.db
    .query('ledgerAccounts')
    .withIndex('by_code', (builder) => builder
      .eq('environment', 'mock')
      .eq('currency', 'PLN')
      .eq('code', code))
    .unique();
  if (existing) return existing;
  const id = await ctx.db.insert('ledgerAccounts', {
    code,
    ownerBillingAccountId,
    accountType,
    currency: 'PLN',
    environment: 'mock',
    createdAt: Date.now(),
  });
  return (await ctx.db.get(id))!;
}

async function writeFinancialAudit(
  ctx: MutationCtx,
  actorId: string,
  action: string,
  resourceType: string,
  resourceId: string,
  metadata?: Record<string, unknown>,
) {
  const eventId = deterministicMockReference('audit_mock', `${action}:${resourceType}:${resourceId}`);
  const existing = await ctx.db
    .query('financialAuditEvents')
    .withIndex('by_event', (builder) => builder.eq('environment', 'mock').eq('eventId', eventId))
    .unique();
  if (!existing) {
    await ctx.db.insert('financialAuditEvents', {
      eventId,
      actorId,
      action,
      resourceType,
      resourceId,
      environment: 'mock',
      metadata,
      createdAt: Date.now(),
    });
  }
}

export const getPaymentSandboxStatus = query({
  args: {},
  handler: async () => ({
    mode: paymentExecutionMode(),
    mockAvailable: paymentExecutionMode() === 'mock',
    stripeTestAdapterImplemented: false,
    liveExecutionEnabled: false,
    usesRealFunds: false,
  }),
});

export const getLaunchPricing = query({
  args: {},
  handler: async () => ({
    ...RELOK8_LAUNCH_PRICING,
    relok8PayBasisPoints: RELOK8_PAY_PRICING.relok8PayBasisPoints,
    tenantTrigger: 'after_landlord_approval',
    landlordBillingStarts: 'move_in',
    landlordBillingStops: 'tenancy_end',
    checkoutEnabled: false,
    sandboxOnly: true,
  }),
});

export const getRelok8PayQuote = query({
  args: { rentMinor: v.number() },
  handler: async (ctx, args) => {
    await requireIdentity(ctx);
    return { ...calculateRelok8PayQuote(args.rentMinor), estimateOnly: true, charged: false };
  },
});

export const getReservationQuote = query({
  args: { applicationId: v.id('domainRecords') },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    const application = await ctx.db.get(args.applicationId);
    if (!application || application.kind !== 'application' || application.ownerId !== identity.subject) {
      throw new Error('Reservation request unavailable');
    }
    if (application.data.status !== 'approved') {
      throw new Error('Landlord approval is required before a reservation fee can be quoted');
    }
    const snapshot = application.data.pricingSnapshot || {};
    return {
      currency: snapshot.currency || RELOK8_LAUNCH_PRICING.currency,
      tenantAmountGrosze: snapshot.tenantReservationConfirmationGrosze || RELOK8_LAUNCH_PRICING.tenantReservationConfirmationGrosze,
      landlordMonthlyAmountGrosze: snapshot.landlordActiveTenancyMonthlyGrosze || RELOK8_LAUNCH_PRICING.landlordActiveTenancyMonthlyGrosze,
      charged: false,
      checkoutEnabled: false,
      status: 'AWAITING_PAYMENT_PROVIDER',
    };
  },
});

export const acceptMockRelok8PayAgreement = mutation({
  args: { tenancyId: v.id('tenancies'), termsVersion: v.string() },
  handler: async (ctx, args) => {
    requireMockPaymentSandbox();
    const identity = await requireIdentity(ctx);
    const termsVersion = args.termsVersion.trim();
    if (!termsVersion || termsVersion.length > 100) throw new Error('Invalid terms version');
    const tenancy = await ctx.db.get(args.tenancyId);
    if (!tenancy || !['pending', 'current'].includes(tenancy.status)) throw new Error('Tenancy unavailable');
    if (tenancy.currency !== 'PLN') throw new Error('Sandbox supports PLN only');
    const parties = await ctx.db
      .query('tenancyParties')
      .withIndex('by_tenancy_user', (builder) => builder.eq('tenancyId', args.tenancyId).eq('userId', identity.subject))
      .collect();
    const party = parties.find((candidate) =>
      candidate.status === 'active' &&
      (candidate.role === 'tenant' || candidate.role === 'landlord') &&
      (!candidate.validTo || candidate.validTo > Date.now()));
    if (!party) throw new Error('Forbidden');
    const account = await ensureMockBillingAccount(ctx, identity.subject, party.role === 'landlord' ? 'landlord_operator' : 'tenant');
    const pricing = await ensureMockPricingVersion(ctx);
    const agreements = await ctx.db
      .query('billingAgreements')
      .withIndex('by_tenancy_product', (builder) => builder.eq('tenancyId', args.tenancyId).eq('product', 'relok8_pay').eq('environment', 'mock'))
      .collect();
    const existing = agreements.find((agreement) =>
      agreement.payerUserId === identity.subject && ['accepted', 'active'].includes(agreement.status));
    if (existing) return { agreementId: existing._id, status: existing.status, duplicate: true };
    const now = Date.now();
    const agreementId = await ctx.db.insert('billingAgreements', {
      billingAccountId: account._id,
      payerUserId: identity.subject,
      product: 'relok8_pay',
      propertyId: tenancy.propertyId,
      tenancyId: tenancy._id,
      pricingVersionId: pricing._id,
      environment: 'mock',
      termsVersion,
      status: 'active',
      acceptedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await writeFinancialAudit(ctx, identity.subject, 'agreement.accepted', 'billingAgreement', String(agreementId), {
      tenancyId: String(tenancy._id), role: party.role, termsVersion,
    });
    return { agreementId, status: 'active' as const, duplicate: false };
  },
});

export const createMockRentCheckout = mutation({
  args: { tenancyId: v.id('tenancies'), billingPeriod: v.string(), outcome: mockOutcome },
  handler: async (ctx, args) => {
    requireMockPaymentSandbox();
    const identity = await requireIdentity(ctx);
    const tenancy = await ctx.db.get(args.tenancyId);
    if (!tenancy || tenancy.status !== 'current') throw new Error('A current tenancy is required');
    if (tenancy.currency !== 'PLN') throw new Error('Sandbox supports PLN only');
    const property = await ctx.db.get(tenancy.propertyId);
    if (!property || property.status !== 'active') throw new Error('Property unavailable');
    const parties = await ctx.db.query('tenancyParties').withIndex('by_tenancy', (builder) => builder.eq('tenancyId', tenancy._id)).collect();
    const activeParty = (role: 'tenant' | 'landlord') => parties.find((candidate) =>
      candidate.role === role && candidate.status === 'active' && (!candidate.validTo || candidate.validTo > Date.now()));
    const tenantParty = activeParty('tenant');
    const landlordParty = activeParty('landlord');
    if (!tenantParty || tenantParty.userId !== identity.subject) throw new Error('Forbidden');
    if (!landlordParty) throw new Error('An active landlord party is required');
    const period = parseBillingPeriod(args.billingPeriod);
    if (period.start < tenancy.startDate || period.end > tenancy.endDate) {
      throw new Error('Billing period must be fully inside the current tenancy; proration is not configured');
    }
    const pricing = await ensureMockPricingVersion(ctx);
    const agreements = await ctx.db
      .query('billingAgreements')
      .withIndex('by_tenancy_product', (builder) => builder.eq('tenancyId', tenancy._id).eq('product', 'relok8_pay').eq('environment', 'mock'))
      .collect();
    for (const requiredUserId of [tenantParty.userId, landlordParty.userId]) {
      const accepted = agreements.some((agreement) =>
        agreement.payerUserId === requiredUserId && agreement.pricingVersionId === pricing._id && agreement.status === 'active');
      if (!accepted) throw new Error('Both tenant and landlord must accept the sandbox agreement');
    }
    const landlordAccount = await ensureMockBillingAccount(ctx, landlordParty.userId, 'landlord_operator');
    if (landlordAccount.status !== 'test_ready') throw new Error('Landlord test account is not ready');
    const idempotencyKey = `rent:${tenancy._id}:${args.billingPeriod}:${pricing._id}`;
    const existingObligation = await ctx.db
      .query('rentalObligations')
      .withIndex('by_idempotency', (builder) => builder.eq('environment', 'mock').eq('idempotencyKey', idempotencyKey))
      .unique();
    if (existingObligation) {
      const attempts = await ctx.db.query('paymentAttempts').withIndex('by_obligation', (builder) => builder.eq('obligationId', existingObligation._id)).collect();
      return {
        obligationId: existingObligation._id,
        paymentAttemptId: attempts[0]?._id,
        status: existingObligation.status,
        totalMinor: existingObligation.totalMinor,
        duplicate: true,
        usesRealFunds: false,
      };
    }
    const quote = calculateRelok8PayQuote(tenancy.rentMinor);
    const attemptStatus = args.outcome;
    const obligationStatus = args.outcome === 'succeeded' ? 'paid' : args.outcome === 'processing' ? 'payment_pending' : args.outcome;
    const now = Date.now();
    const actualProcessorExpenseMinor = args.outcome === 'succeeded' ? quote.estimatedProcessorExpenseMinor : undefined;
    const landlordSettlementMinor = actualProcessorExpenseMinor === undefined
      ? undefined
      : calculateLandlordSettlement(quote.tenantTotalMinor, quote.commissionMinor, actualProcessorExpenseMinor);
    const obligationId = await ctx.db.insert('rentalObligations', {
      propertyId: tenancy.propertyId,
      tenancyId: tenancy._id,
      payerUserId: identity.subject,
      beneficiaryBillingAccountId: landlordAccount._id,
      product: 'rent',
      billingPeriod: args.billingPeriod,
      periodStart: period.start,
      periodEnd: period.end,
      dueDate: period.dueDate,
      currency: quote.currency,
      rentMinor: quote.rentMinor,
      platformFeeMinor: quote.commissionMinor,
      totalMinor: quote.tenantTotalMinor,
      estimatedProcessorExpenseMinor: quote.estimatedProcessorExpenseMinor,
      actualProcessorExpenseMinor,
      landlordSettlementMinor,
      pricingVersionId: pricing._id,
      environment: 'mock',
      status: obligationStatus,
      idempotencyKey,
      createdAt: now,
      updatedAt: now,
    });
    const providerAttemptRef = deterministicMockReference('pay_mock', idempotencyKey);
    const paymentAttemptId = await ctx.db.insert('paymentAttempts', {
      obligationId,
      payerUserId: identity.subject,
      provider: 'mock',
      environment: 'mock',
      providerAttemptRef,
      idempotencyKey: `attempt:${idempotencyKey}:1`,
      amountMinor: quote.tenantTotalMinor,
      currency: quote.currency,
      status: attemptStatus,
      failureCode: args.outcome === 'failed' ? 'mock_declined' : undefined,
      createdAt: now,
      updatedAt: now,
    });
    const providerEventRef = deterministicMockReference('evt_mock', `${providerAttemptRef}:${args.outcome}`);
    const providerEventId = await ctx.db.insert('providerEvents', {
      provider: 'mock',
      environment: 'mock',
      providerEventId: providerEventRef,
      eventType: `payment.${args.outcome}`,
      accountRef: landlordAccount.providerAccountRef,
      objectRef: providerAttemptRef,
      payloadHash: deterministicMockReference('sha_mock', `${providerAttemptRef}:${args.outcome}:${quote.tenantTotalMinor}`),
      status: 'processed',
      occurredAt: now,
      receivedAt: now,
      processedAt: now,
    });
    await ctx.db.insert('providerReferences', {
      provider: 'mock',
      environment: 'mock',
      providerObjectType: 'payment_attempt',
      providerObjectRef: providerAttemptRef,
      resourceType: 'paymentAttempt',
      resourceId: String(paymentAttemptId),
      createdAt: now,
    });
    if (args.outcome === 'succeeded' && landlordSettlementMinor !== undefined && actualProcessorExpenseMinor !== undefined) {
      const clearing = await ensureLedgerAccount(ctx, 'provider_clearing', 'asset');
      const landlordPayable = await ensureLedgerAccount(ctx, `landlord_payable:${landlordAccount._id}`, 'liability', landlordAccount._id);
      const serviceRevenue = await ensureLedgerAccount(ctx, 'relok8_pay_service_revenue', 'revenue');
      const processorPayable = await ensureLedgerAccount(ctx, 'provider_fee_payable', 'liability');
      const canonicalEventId = `mock-payment-succeeded:${providerAttemptRef}`;
      for (const entry of [
        { account: clearing._id, direction: 'debit' as const, amount: quote.tenantTotalMinor },
        { account: landlordPayable._id, direction: 'credit' as const, amount: landlordSettlementMinor },
        { account: serviceRevenue._id, direction: 'credit' as const, amount: quote.commissionMinor },
        { account: processorPayable._id, direction: 'credit' as const, amount: actualProcessorExpenseMinor },
      ]) {
        await ctx.db.insert('ledgerEntries', {
          ledgerAccountId: entry.account,
          canonicalEventId,
          direction: entry.direction,
          amountMinor: entry.amount,
          currency: quote.currency,
          resourceType: 'rentalObligation',
          resourceId: String(obligationId),
          environment: 'mock',
          createdAt: now,
        });
      }
      await ctx.db.insert('settlementRecords', {
        obligationId,
        beneficiaryBillingAccountId: landlordAccount._id,
        providerAttemptRef,
        currency: quote.currency,
        grossRentMinor: quote.rentMinor,
        processorExpenseMinor: actualProcessorExpenseMinor,
        platformFeeMinor: quote.commissionMinor,
        settlementMinor: landlordSettlementMinor,
        environment: 'mock',
        status: 'funds_available',
        createdAt: now,
        updatedAt: now,
      });
      await ctx.db.insert('reconciliationRecords', {
        obligationId,
        paymentAttemptId,
        providerEventId,
        expectedAmountMinor: quote.tenantTotalMinor,
        actualAmountMinor: quote.tenantTotalMinor,
        expectedCurrency: quote.currency,
        actualCurrency: quote.currency,
        environment: 'mock',
        status: 'matched',
        issues: [],
        reconciledAt: now,
      });
    }
    await ctx.db.insert('billingNotifications', {
      userId: identity.subject,
      notificationType: `mock_payment_${args.outcome}`,
      resourceType: 'rentalObligation',
      resourceId: String(obligationId),
      locale: 'en',
      environment: 'mock',
      deduplicationKey: `mock-payment:${obligationId}:${args.outcome}`,
      status: 'queued',
      createdAt: now,
      updatedAt: now,
    });
    await writeFinancialAudit(ctx, identity.subject, `mock_payment.${args.outcome}`, 'rentalObligation', String(obligationId), {
      paymentAttemptId: String(paymentAttemptId),
      providerEventId: String(providerEventId),
      amountMinor: quote.tenantTotalMinor,
      currency: quote.currency,
    });
    return {
      obligationId,
      paymentAttemptId,
      status: obligationStatus,
      totalMinor: quote.tenantTotalMinor,
      duplicate: false,
      usesRealFunds: false,
    };
  },
});

export const listMySandboxActivity = query({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const obligations = await ctx.db
      .query('rentalObligations')
      .withIndex('by_payer_status', (builder) => builder.eq('payerUserId', identity.subject))
      .collect();
    const accounts = await ctx.db
      .query('billingAccounts')
      .withIndex('by_owner_environment', (builder) => builder.eq('ownerUserId', identity.subject).eq('environment', 'mock'))
      .collect();
    const settlementGroups = await Promise.all(accounts.map((account) => ctx.db
      .query('settlementRecords')
      .withIndex('by_beneficiary_status', (builder) => builder.eq('beneficiaryBillingAccountId', account._id))
      .collect()));
    return { environment: 'mock' as const, obligations, settlements: settlementGroups.flat(), usesRealFunds: false };
  },
});

// Legacy names remain fail-closed and cannot bypass the canonical sandbox.
export const createReservationRecord = mutation({ args: {}, handler: unavailable });
export const updateReservationStatus = mutation({ args: {}, handler: unavailable });
export const getReservations = query({ args: {}, handler: unavailable });
export const createEscrowIntent = action({ args: {}, handler: unavailable });
export const captureEscrow = mutation({ args: {}, handler: unavailable });
export const cancelEscrow = mutation({ args: {}, handler: unavailable });
