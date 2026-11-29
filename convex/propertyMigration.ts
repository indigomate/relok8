import { internalMutation, internalQuery } from './_generated/server';
import { v } from 'convex/values';
import {
  PROPERTY_MIGRATION_VERSION,
  addressFingerprint,
  legacyLeaseSourceHash,
  legacyListingStatus,
  legacyTenancyStatus,
  minorUnits,
} from './lib/propertyIdentity';

const tenantPermissions = [
  'view_property',
  'edit_property',
  'manage_listing',
  'view_applications',
  'view_tenancy',
  'manage_handover',
] as const;
const landlordPermissions = [
  'view_property',
  'view_applications',
  'decide_applications',
  'view_tenancy',
  'manage_handover',
  'manage_relationships',
] as const;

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

export const previewLease = internalQuery({
  args: { leaseId: v.id('leases') },
  handler: async (ctx, args) => {
    const lease = await legacyLease(ctx, args.leaseId);
    const prior = await ctx.db
      .query('legacyEntityMappings')
      .withIndex('by_legacy', (query: any) => query.eq('legacyKind', 'lease').eq('legacyId', String(lease._id)))
      .unique();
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
      warnings: warningsFor(lease),
    };
  },
});

export const backfillLease = internalMutation({
  args: { leaseId: v.id('leases') },
  handler: async (ctx, args) => {
    const lease = await legacyLease(ctx, args.leaseId);
    const legacyId = String(lease._id);
    const prior = await ctx.db
      .query('legacyEntityMappings')
      .withIndex('by_legacy', (query: any) => query.eq('legacyKind', 'lease').eq('legacyId', legacyId))
      .unique();
    if (prior) return { created: false, propertyId: prior.targetId, status: prior.status };

    const now = Date.now();
    const warnings = warningsFor(lease);
    const fingerprint = await addressFingerprint('PL', lease.city, lease.address);
    const possibleDuplicates = await ctx.db
      .query('properties')
      .withIndex('by_address_fingerprint', (query: any) => query.eq('addressFingerprint', fingerprint))
      .collect();
    if (possibleDuplicates.length) warnings.push('possible_duplicate_address');

    const propertyId = await ctx.db.insert('properties', {
      publicRef: `R8-${crypto.randomUUID()}`,
      kind: 'rental_unit',
      countryCode: 'PL',
      city: lease.city,
      addressLine1: lease.address,
      addressFingerprint: fingerprint,
      status: possibleDuplicates.length ? 'conflict' : 'active',
      verificationStatus: 'unverified',
      legacyLeaseId: lease._id,
      createdBy: lease.ownerId || 'legacy-migration',
      createdAt: now,
      updatedAt: now,
    });
    const tenancyStatus = legacyTenancyStatus(lease);
    const tenancyId = await ctx.db.insert('tenancies', {
      propertyId,
      status: tenancyStatus,
      startDate: lease.moveInDate,
      endDate: lease.leaseEndDate,
      rentMinor: minorUnits(lease.monthlyRent),
      depositMinor: minorUnits(lease.deposit),
      currency: 'PLN',
      legacyLeaseId: lease._id,
      createdAt: now,
      updatedAt: now,
    });
    if (lease.ownerId) {
      await ctx.db.insert('tenancyParties', {
        tenancyId,
        userId: lease.ownerId,
        role: 'tenant',
        status: tenancyStatus === 'current' ? 'active' : 'ended',
        validFrom: now,
        ...(tenancyStatus === 'ended' ? { validTo: now } : {}),
        createdAt: now,
      });
      await ctx.db.insert('propertyRelationships', {
        propertyId,
        userId: lease.ownerId,
        relationshipType: 'tenant',
        status: tenancyStatus === 'current' ? 'active' : 'revoked',
        permissions: [...tenantPermissions],
        authorizationSource: 'legacy',
        legacyLeaseId: lease._id,
        validFrom: now,
        ...(tenancyStatus === 'ended' ? { validTo: now, revokedAt: now } : {}),
        createdAt: now,
        updatedAt: now,
      });
    }
    if (lease.landlordUserId) {
      await ctx.db.insert('tenancyParties', {
        tenancyId,
        userId: lease.landlordUserId,
        role: 'landlord',
        status: 'active',
        validFrom: now,
        createdAt: now,
      });
      await ctx.db.insert('propertyRelationships', {
        propertyId,
        userId: lease.landlordUserId,
        relationshipType: 'landlord',
        status: 'active',
        permissions: [...landlordPermissions],
        authorizationSource: 'legacy',
        legacyLeaseId: lease._id,
        validFrom: now,
        createdAt: now,
        updatedAt: now,
      });
    }
    const listingId = await ctx.db.insert('propertyListings', {
      propertyId,
      tenancyId,
      publisherUserId: lease.ownerId || 'legacy-migration',
      status: legacyListingStatus(lease.status),
      title: lease.title,
      availableFrom: lease.moveInDate,
      rentMinor: minorUnits(lease.monthlyRent),
      depositMinor: minorUnits(lease.deposit),
      currency: 'PLN',
      photos: lease.images || [],
      legacyLeaseId: lease._id,
      createdAt: now,
      updatedAt: now,
    });
    const mappingStatus = warnings.length ? 'needs_review' : 'mapped';
    await ctx.db.insert('legacyEntityMappings', {
      legacyKind: 'lease',
      legacyId,
      targetKind: 'property',
      targetId: String(propertyId),
      migrationVersion: PROPERTY_MIGRATION_VERSION,
      sourceHash: await legacyLeaseSourceHash(lease),
      status: mappingStatus,
      notes: warnings,
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert('auditEvents', {
      eventId: crypto.randomUUID(),
      action: 'legacy_lease_backfilled',
      resourceType: 'property',
      resourceId: String(propertyId),
      source: 'property_migration_v1',
      metadata: { legacyLeaseId: legacyId, tenancyId: String(tenancyId), listingId: String(listingId), warnings },
      createdAt: now,
    });
    return { created: true, propertyId, tenancyId, listingId, status: mappingStatus, warnings };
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
