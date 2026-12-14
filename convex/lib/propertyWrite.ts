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


/**
 * Grants Property DNA landlord access only after the existing verified invitation
 * flow has authenticated the recipient. Email presence alone never grants access.
 */
export async function bindVerifiedLandlordToProperty(ctx: any, lease: any, landlordUserId: string) {
  const mapping = await ctx.db
    .query('legacyEntityMappings')
    .withIndex('by_legacy', (q: any) => q.eq('legacyKind', 'lease').eq('legacyId', String(lease._id)))
    .unique();

  if (!mapping) {
    await createPropertyDNAForLease(ctx, { ...lease, landlordUserId });
  }

  const resolvedMapping = mapping || await ctx.db
    .query('legacyEntityMappings')
    .withIndex('by_legacy', (q: any) => q.eq('legacyKind', 'lease').eq('legacyId', String(lease._id)))
    .unique();
  if (!resolvedMapping) throw new Error('Property DNA mapping could not be created');

  const propertyId = ctx.db.normalizeId('properties', resolvedMapping.targetId);
  if (!propertyId) throw new Error('Property DNA record is unavailable');

  const now = Date.now();
  const existingRelationship = await ctx.db
    .query('propertyRelationships')
    .withIndex('by_property_user_type', (q: any) =>
      q.eq('propertyId', propertyId).eq('userId', landlordUserId).eq('relationshipType', 'landlord'))
    .unique();

  if (existingRelationship) {
    await ctx.db.patch(existingRelationship._id, {
      status: 'active',
      permissions: [...landlordPermissions],
      authorizationSource: 'invitation',
      validFrom: existingRelationship.validFrom || now,
      validTo: undefined,
      revokedAt: undefined,
      updatedAt: now,
    });
  } else {
    await ctx.db.insert('propertyRelationships', {
      propertyId,
      userId: landlordUserId,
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

  const tenancies = await ctx.db
    .query('tenancies')
    .withIndex('by_legacy_lease', (q: any) => q.eq('legacyLeaseId', lease._id))
    .collect();
  const currentTenancy = tenancies
    .filter((tenancy: any) => tenancy.status === 'current')
    .sort((a: any, b: any) => b.createdAt - a.createdAt)[0];

  if (currentTenancy) {
    const party = await ctx.db
      .query('tenancyParties')
      .withIndex('by_tenancy_user', (q: any) =>
        q.eq('tenancyId', currentTenancy._id).eq('userId', landlordUserId))
      .unique();
    if (party) {
      await ctx.db.patch(party._id, { role: 'landlord', status: 'active', validTo: undefined });
    } else {
      await ctx.db.insert('tenancyParties', {
        tenancyId: currentTenancy._id,
        userId: landlordUserId,
        role: 'landlord',
        status: 'active',
        validFrom: now,
        createdAt: now,
      });
    }
  }

  await ctx.db.insert('auditEvents', {
    eventId: crypto.randomUUID(),
    actorId: landlordUserId,
    action: 'verified_landlord_relationship_bound',
    resourceType: 'property',
    resourceId: String(propertyId),
    source: 'verified_landlord_invitation',
    metadata: { legacyLeaseId: String(lease._id) },
    createdAt: now,
  });

  return { propertyId };
}
