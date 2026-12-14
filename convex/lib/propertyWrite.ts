import { addressFingerprint, legacyLeaseSourceHash, legacyListingStatus, legacyTenancyStatus, minorUnits, PROPERTY_MIGRATION_VERSION } from './propertyIdentity';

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

/**
 * Atomically creates the Property DNA representation for a newly-created legacy lease.
 * The legacy lease remains the compatibility surface during the dual-write phase.
 * Existing mappings are never duplicated or silently reassigned.
 */
export async function createPropertyDNAForLease(ctx: any, lease: any) {
  const legacyId = String(lease._id);
  const existing = await ctx.db
    .query('legacyEntityMappings')
    .withIndex('by_legacy', (q: any) => q.eq('legacyKind', 'lease').eq('legacyId', legacyId))
    .unique();

  if (existing) {
    return {
      created: false,
      propertyId: ctx.db.normalizeId('properties', existing.targetId),
      status: existing.status,
    };
  }

  const now = Date.now();
  const warnings: string[] = [];
  if (!lease.ownerId) warnings.push('missing_tenant_identity');
  if (lease.landlordContactEmail && !lease.landlordUserId) warnings.push('unbound_landlord_email');
  if (!lease.images?.length) warnings.push('missing_current_photos');

  const fingerprint = await addressFingerprint('PL', lease.city, lease.address);
  const possibleDuplicates = await ctx.db
    .query('properties')
    .withIndex('by_address_fingerprint', (q: any) => q.eq('addressFingerprint', fingerprint))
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
      status: tenancyStatus === 'current' ? 'active' : 'ended',
      validFrom: now,
      ...(tenancyStatus === 'ended' ? { validTo: now } : {}),
      createdAt: now,
    });
    await ctx.db.insert('propertyRelationships', {
      propertyId,
      userId: lease.landlordUserId,
      relationshipType: 'landlord',
      status: 'active',
      permissions: [...landlordPermissions],
      authorizationSource: 'invitation',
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

  await ctx.db.insert('legacyEntityMappings', {
    legacyKind: 'lease',
    legacyId,
    targetKind: 'property',
    targetId: String(propertyId),
    migrationVersion: PROPERTY_MIGRATION_VERSION,
    sourceHash: await legacyLeaseSourceHash(lease),
    status: warnings.length ? 'needs_review' : 'mapped',
    notes: warnings,
    createdAt: now,
    updatedAt: now,
  });

  await ctx.db.insert('auditEvents', {
    eventId: crypto.randomUUID(),
    actorId: lease.ownerId,
    action: 'property_dna_created_from_lease',
    resourceType: 'property',
    resourceId: String(propertyId),
    source: 'lease_create_dual_write_v1',
    metadata: {
      legacyLeaseId: legacyId,
      tenancyId: String(tenancyId),
      listingId: String(listingId),
      warnings,
    },
    createdAt: now,
  });

  return {
    created: true,
    propertyId,
    tenancyId,
    listingId,
    status: warnings.length ? 'needs_review' : 'mapped',
    warnings,
  };
}
