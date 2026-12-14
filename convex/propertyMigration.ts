import { internalMutation, internalQuery } from './_generated/server';
import { v } from 'convex/values';
import {
  addressFingerprint,
  legacyLeaseSourceHash,
  legacyListingStatus,
  legacyTenancyStatus,
  minorUnits,
} from './lib/propertyIdentity';
import { createPropertyDNAForLease } from './lib/propertyWrite';

async function legacyLease(ctx: any, leaseId: any) {
  const lease = await ctx.db.get(leaseId);
  if (!lease) throw new Error('Legacy lease not found');
  return lease;
}

function warningsFor(lease: any): string[] {
  const warnings: string[] = [];
  if (!lease.ownerId) warnings.push('missing_tenant_identity');
  if (lease.landlordContactEmail && !lease.landlordUserId) warnings.push('unbound_landlord_email');
  if (!lease.images?.length) warnings.push('missing_current_photos');
  return warnings;
}

async function previewLegacyLease(ctx: any, lease: any) {
  const prior = await ctx.db
    .query('legacyEntityMappings')
    .withIndex('by_legacy', (query: any) => query.eq('legacyKind', 'lease').eq('legacyId', String(lease._id)))
    .unique();
  const warnings = warningsFor(lease);
  if (!prior) {
    const fingerprint = await addressFingerprint('PL', lease.city, lease.address);
    const possibleDuplicates = await ctx.db
      .query('properties')
      .withIndex('by_address_fingerprint', (query: any) => query.eq('addressFingerprint', fingerprint))
      .collect();
    if (possibleDuplicates.length) warnings.push('possible_duplicate_address');
  }
  return {
    alreadyMapped: Boolean(prior),
    legacyId: String(lease._id),
    proposed: {
      kind: 'rental_unit',
      city: lease.city,
      countryCode: 'PL',
      title: lease.title,
      listingStatus: legacyListingStatus(lease.status),
      tenancyStatus: legacyTenancyStatus(lease),
      rentMinor: minorUnits(lease.monthlyRent),
      depositMinor: minorUnits(lease.deposit),
    },
    warnings: prior ? (prior.notes || []) : warnings,
    mappingStatus: prior?.status || null,
  };
}

export const previewLease = internalQuery({
  args: { leaseId: v.id('leases') },
  handler: async (ctx, args) => previewLegacyLease(ctx, await legacyLease(ctx, args.leaseId)),
});

export const backfillLease = internalMutation({
  args: { leaseId: v.id('leases') },
  handler: async (ctx, args) => {
    const lease = await legacyLease(ctx, args.leaseId);
    const result = await createPropertyDNAForLease(ctx, lease);
    return {
      ...result,
      propertyId: result.created ? result.propertyId : String(result.propertyId),
    };
  },
});

/**
 * Processes one bounded page of legacy leases. Call repeatedly with the same
 * migrationKey/version/mode until status is completed. Each page is one atomic
 * Convex transaction; a failed page rolls back and can be retried safely.
 *
 * Use separate migration keys for dry-run and write runs, for example:
 * property-dna-v1-dry-run and property-dna-v1-write.
 */
export const backfillBatch = internalMutation({
  args: {
    migrationKey: v.string(),
    version: v.number(),
    mode: v.union(v.literal('dry_run'), v.literal('write')),
    batchSize: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const batchSize = args.batchSize ?? 50;
    if (!args.migrationKey.trim() || args.migrationKey.length > 100) throw new Error('Invalid migration key');
    if (!Number.isInteger(args.version) || args.version < 1) throw new Error('Invalid migration version');
    if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 100) throw new Error('Batch size must be between 1 and 100');

    const existing = await ctx.db
      .query('migrationRuns')
      .withIndex('by_key_version', (query: any) => query.eq('migrationKey', args.migrationKey).eq('version', args.version))
      .unique();
    if (existing && existing.mode !== args.mode) throw new Error('Use a separate migration key for each mode');
    if (existing?.status === 'completed') {
      return {
        alreadyCompleted: true,
        status: existing.status,
        processed: existing.processed,
        needsReview: existing.needsReview,
        failed: existing.failed,
      };
    }

    const cursor = existing?.checkpoint ?? null;
    const page = await ctx.db.query('leases').order('asc').paginate({ numItems: batchSize, cursor });
    let batchNeedsReview = 0;
    let created = 0;
    let alreadyMapped = 0;

    for (const lease of page.page) {
      if (args.mode === 'dry_run') {
        const preview = await previewLegacyLease(ctx, lease);
        if (preview.warnings.length) batchNeedsReview += 1;
        if (preview.alreadyMapped) alreadyMapped += 1;
      } else {
        const result = await createPropertyDNAForLease(ctx, lease);
        if (result.created) created += 1;
        else alreadyMapped += 1;
        if (result.status === 'needs_review') batchNeedsReview += 1;
      }
    }

    const now = Date.now();
    const processed = (existing?.processed || 0) + page.page.length;
    const needsReview = (existing?.needsReview || 0) + batchNeedsReview;
    const nextStatus = page.isDone ? 'completed' : 'running';
    const checkpoint = page.isDone ? undefined : page.continueCursor;
    if (existing) {
      await ctx.db.patch(existing._id, {
        status: nextStatus,
        processed,
        needsReview,
        checkpoint,
        updatedAt: now,
        ...(page.isDone ? { completedAt: now } : {}),
      });
    } else {
      await ctx.db.insert('migrationRuns', {
        migrationKey: args.migrationKey,
        version: args.version,
        mode: args.mode,
        status: nextStatus,
        processed,
        needsReview,
        failed: 0,
        checkpoint,
        startedAt: now,
        updatedAt: now,
        ...(page.isDone ? { completedAt: now } : {}),
      });
    }

    return {
      alreadyCompleted: false,
      status: nextStatus,
      mode: args.mode,
      processed,
      batchProcessed: page.page.length,
      created,
      alreadyMapped,
      needsReview,
      failed: existing?.failed || 0,
      hasMore: !page.isDone,
    };
  },
});

export const reconcileLease = internalQuery({
  args: { leaseId: v.id('leases') },
  handler: async (ctx, args) => {
    const lease = await legacyLease(ctx, args.leaseId);
    const mapping = await ctx.db
      .query('legacyEntityMappings')
      .withIndex('by_legacy', (query: any) => query.eq('legacyKind', 'lease').eq('legacyId', String(lease._id)))
      .unique();
    if (!mapping) return { mapped: false, differences: ['missing_mapping'] };
    const propertyId = ctx.db.normalizeId('properties', mapping.targetId);
    const property = propertyId ? await ctx.db.get(propertyId) : null;
    if (!property) return { mapped: false, differences: ['missing_property'] };
    const differences: string[] = [];
    if (property.city !== lease.city) differences.push('city');
    if (property.addressLine1 !== lease.address) differences.push('address');
    if (property.legacyLeaseId !== lease._id) differences.push('legacy_link');
    const currentHash = await legacyLeaseSourceHash(lease);
    if (mapping.sourceHash !== currentHash) differences.push('source_changed');
    return { mapped: true, propertyId, mappingStatus: mapping.status, differences };
  },
});
