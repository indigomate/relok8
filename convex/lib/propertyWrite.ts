import { addressFingerprint, legacyLeaseSourceHash, legacyListingStatus, legacyTenancyStatus, minorUnits, PROPERTY_MIGRATION_VERSION } from './propertyIdentity';
import { restoreInitialOwnerTenancy } from './ownerTenancy';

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
    ...(lease.district ? { district: lease.district } : {}),
    title: lease.title,
    addressLine1: lease.address,
    roomType: lease.roomType,
    areaM2: lease.areaM2,
    ...(typeof lease.floor === 'number' ? { floor: lease.floor } : {}),
    addressFingerprint: fingerprint,
    status: possibleDuplicates.length ? 'conflict' : 'active',
    verificationStatus: lease.landlordUserId ? 'verified' : 'unverified',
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

  const czynszMinor = typeof lease.czynszAdmin === 'number' ? minorUnits(lease.czynszAdmin) : undefined;
  const fixedBillsMinor = typeof lease.fixedBillsPLN === 'number' ? minorUnits(lease.fixedBillsPLN) : undefined;

  const listingId = await ctx.db.insert('propertyListings', {
    propertyId,
    tenancyId,
    publisherUserId: lease.ownerId || 'legacy-migration',
    status: legacyListingStatus(lease.status),
    title: lease.title,
    city: lease.city,
    roomType: lease.roomType,
    areaM2: lease.areaM2,
    availableFrom: lease.moveInDate,
    leaseEndDate: lease.leaseEndDate,
    rentMinor: minorUnits(lease.monthlyRent),
    ...(czynszMinor !== undefined ? { czynszMinor } : {}),
    depositMinor: minorUnits(lease.deposit),
    ...(lease.billsMode ? { billsMode: lease.billsMode } : {}),
    ...(fixedBillsMinor !== undefined ? { fixedBillsMinor } : {}),
    ...(typeof lease.isFurnished === 'boolean' ? { isFurnished: lease.isFurnished } : {}),
    ...(typeof lease.meldunekAllowed === 'boolean' ? { meldunekAllowed: lease.meldunekAllowed } : {}),
    advertisingPermission: (lease.placeState as any)?.advertisingPermission === true,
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
      .filter((q: any) => q.eq(q.field('role'), 'landlord'))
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

  const updatedLease = await ctx.db.get(lease._id);
  if (updatedLease && resolvedMapping) {
    await ctx.db.patch(resolvedMapping._id, {
      sourceHash: await legacyLeaseSourceHash(updatedLease),
      status: 'mapped',
      updatedAt: now,
    });
  }

  return { propertyId };
}


/**
 * Records a completed takeover as a new tenancy on the same permanent property.
 * The outgoing tenancy and its parties are retained as ended history.
 */
export async function completePropertyDNATransfer(ctx: any, lease: any, incomingTenantId: string, now = Date.now()) {
  await createPropertyDNAForLease(ctx, lease);
  const mapping = await ctx.db
    .query('legacyEntityMappings')
    .withIndex('by_legacy', (q: any) => q.eq('legacyKind', 'lease').eq('legacyId', String(lease._id)))
    .unique();
  if (!mapping) throw new Error('Property DNA mapping is unavailable');
  const propertyId = ctx.db.normalizeId('properties', mapping.targetId);
  if (!propertyId) throw new Error('Property DNA record is unavailable');

  const property = await ctx.db.get(propertyId);
  if (!property) throw new Error('Property DNA record is unavailable');

  const tenancies = await ctx.db
    .query('tenancies')
    .withIndex('by_legacy_lease', (q: any) => q.eq('legacyLeaseId', lease._id))
    .collect();
  const outgoing = tenancies
    .filter((tenancy: any) => tenancy.status === 'current')
    .sort((a: any, b: any) => b.createdAt - a.createdAt)[0];

  if (outgoing) {
    await ctx.db.patch(outgoing._id, { status: 'ended', updatedAt: now });
    const outgoingParties = await ctx.db
      .query('tenancyParties')
      .withIndex('by_tenancy', (q: any) => q.eq('tenancyId', outgoing._id))
      .collect();
    for (const party of outgoingParties) {
      if (party.status === 'active') {
        await ctx.db.patch(party._id, { status: 'ended', validTo: now });
      }
    }
  }

  // The outgoing tenant must lose property-wide permissions in this same transaction.
  if (lease.ownerId && lease.ownerId !== incomingTenantId) {
    const departing = await ctx.db.query('propertyRelationships')
      .withIndex('by_property_user_type', (q: any) => q.eq('propertyId', propertyId)
        .eq('userId', lease.ownerId).eq('relationshipType', 'tenant')).unique();
    if (departing?.status === 'active') {
      await ctx.db.patch(departing._id, {status: 'revoked', revokedAt: now, validTo: now, updatedAt: now});
    }
  }

  const incoming = await ctx.db.insert('tenancies', {
    propertyId,
    status: 'current',
    startDate: lease.moveInDate,
    endDate: lease.leaseEndDate,
    rentMinor: minorUnits(lease.monthlyRent),
    depositMinor: minorUnits(lease.deposit),
    currency: 'PLN',
    legacyLeaseId: lease._id,
    createdAt: now,
    updatedAt: now,
  });

  await ctx.db.insert('tenancyParties', {
    tenancyId: incoming,
    userId: incomingTenantId,
    role: 'tenant',
    status: 'active',
    validFrom: now,
    createdAt: now,
  });

  if (lease.landlordUserId) {
    await ctx.db.insert('tenancyParties', {
      tenancyId: incoming,
      userId: lease.landlordUserId,
      role: 'landlord',
      status: 'active',
      validFrom: now,
      createdAt: now,
    });
  }

  const tenantRelationship = await ctx.db
    .query('propertyRelationships')
    .withIndex('by_property_user_type', (q: any) =>
      q.eq('propertyId', propertyId).eq('userId', incomingTenantId).eq('relationshipType', 'tenant'))
    .unique();
  if (tenantRelationship) {
    await ctx.db.patch(tenantRelationship._id, {
      status: 'active',
      permissions: [...tenantPermissions],
      authorizationSource: 'tenancy',
      validFrom: now,
      validTo: undefined,
      revokedAt: undefined,
      updatedAt: now,
    });
  } else {
    await ctx.db.insert('propertyRelationships', {
      propertyId,
      userId: incomingTenantId,
      relationshipType: 'tenant',
      status: 'active',
      permissions: [...tenantPermissions],
      authorizationSource: 'tenancy',
      legacyLeaseId: lease._id,
      validFrom: now,
      createdAt: now,
      updatedAt: now,
    });
  }

  const listings = await ctx.db
    .query('propertyListings')
    .withIndex('by_legacy_lease', (q: any) => q.eq('legacyLeaseId', lease._id))
    .collect();
  for (const listing of listings) {
    await ctx.db.patch(listing._id, {
      tenancyId: incoming,
      status: 'closed',
      updatedAt: now,
    });
  }

  await ctx.db.patch(mapping._id, {
    sourceHash: await legacyLeaseSourceHash({ ...lease, status: 'TRANSFERRED' }),
    updatedAt: now,
  });

  await ctx.db.insert('auditEvents', {
    eventId: crypto.randomUUID(),
    actorId: incomingTenantId,
    action: 'property_tenancy_transferred',
    resourceType: 'property',
    resourceId: String(propertyId),
    source: 'takeover_workflow',
    metadata: {
      legacyLeaseId: String(lease._id),
      outgoingTenancyId: outgoing ? String(outgoing._id) : null,
      incomingTenancyId: String(incoming),
      incomingTenantId,
    },
    createdAt: now,
  });

  return { propertyId, outgoingTenancyId: outgoing?._id ?? null, incomingTenancyId: incoming };
}


/**
 * Mirrors editable property/listing/active-tenancy fields after an authorized
 * legacy listing edit. Historical and ended tenancies are never rewritten.
 */
export async function syncPropertyDNAFromLease(ctx: any, lease: any) {
  await createPropertyDNAForLease(ctx, lease);
  await restoreInitialOwnerTenancy(ctx, lease);
  const mapping = await ctx.db
    .query('legacyEntityMappings')
    .withIndex('by_legacy', (q: any) => q.eq('legacyKind', 'lease').eq('legacyId', String(lease._id)))
    .unique();
  if (!mapping) throw new Error('Property DNA mapping is unavailable');
  const propertyId = ctx.db.normalizeId('properties', mapping.targetId);
  if (!propertyId) throw new Error('Property DNA record is unavailable');

  const property = await ctx.db.get(propertyId);
  if (!property) throw new Error('Property DNA record is unavailable');
  const fingerprint = await addressFingerprint('PL', lease.city, lease.address);
  const duplicateProperties = await ctx.db
    .query('properties')
    .withIndex('by_address_fingerprint', (q: any) => q.eq('addressFingerprint', fingerprint))
    .collect();
  const hasDuplicate = duplicateProperties.some((candidate: any) => candidate._id !== propertyId);

  const czynszMinor = typeof lease.czynszAdmin === 'number' ? minorUnits(lease.czynszAdmin) : undefined;
  const fixedBillsMinor = typeof lease.fixedBillsPLN === 'number' ? minorUnits(lease.fixedBillsPLN) : undefined;

  await ctx.db.patch(propertyId, {
    city: lease.city,
    ...(lease.district ? { district: lease.district } : {}),
    title: lease.title,
    addressLine1: lease.address,
    roomType: lease.roomType,
    areaM2: lease.areaM2,
    ...(typeof lease.floor === 'number' ? { floor: lease.floor } : {}),
    addressFingerprint: fingerprint,
    status: hasDuplicate ? 'conflict' : property.status,
    updatedAt: Date.now(),
  });

  const listings = await ctx.db
    .query('propertyListings')
    .withIndex('by_legacy_lease', (q: any) => q.eq('legacyLeaseId', lease._id))
    .collect();
  const latestListing = listings.sort((a: any, b: any) => b.createdAt - a.createdAt)[0];
  if (latestListing) {
    await ctx.db.patch(latestListing._id, {
      status: legacyListingStatus(lease.status),
      title: lease.title,
      city: lease.city,
      roomType: lease.roomType,
      areaM2: lease.areaM2,
      availableFrom: lease.moveInDate,
      leaseEndDate: lease.leaseEndDate,
      rentMinor: minorUnits(lease.monthlyRent),
      ...(czynszMinor !== undefined ? { czynszMinor } : {}),
      depositMinor: minorUnits(lease.deposit),
      ...(lease.billsMode ? { billsMode: lease.billsMode } : {}),
      ...(fixedBillsMinor !== undefined ? { fixedBillsMinor } : {}),
      ...(typeof lease.isFurnished === 'boolean' ? { isFurnished: lease.isFurnished } : {}),
      ...(typeof lease.meldunekAllowed === 'boolean' ? { meldunekAllowed: lease.meldunekAllowed } : {}),
      advertisingPermission: (lease.placeState as any)?.advertisingPermission === true,
      photos: lease.images || [],
      updatedAt: Date.now(),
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
    await ctx.db.patch(currentTenancy._id, {
      startDate: lease.moveInDate,
      endDate: lease.leaseEndDate,
      rentMinor: minorUnits(lease.monthlyRent),
      depositMinor: minorUnits(lease.deposit),
      updatedAt: Date.now(),
    });
  }

  await ctx.db.patch(mapping._id, {
    sourceHash: await legacyLeaseSourceHash(lease),
    updatedAt: Date.now(),
  });

  return { propertyId, listingId: latestListing?._id ?? null, tenancyId: currentTenancy?._id ?? null };
}
