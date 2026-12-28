import {
  addressFingerprint,
  legacyListingStatus,
  legacyTenancyStatus,
  minorUnits,
} from './propertyIdentity';

export const V2_TENANT_PERMISSIONS = [
  'view_property',
  'edit_property',
  'manage_listing',
  'view_applications',
  'view_tenancy',
  'manage_handover',
] as const;

export const V2_LANDLORD_PERMISSIONS = [
  'view_property',
  'view_applications',
  'decide_applications',
  'view_tenancy',
  'manage_handover',
  'manage_relationships',
] as const;

export async function recordPropertyAudit(
  ctx: any,
  args: {
    actorId?: string;
    action: string;
    resourceType: string;
    resourceId: string;
    source: string;
    metadata?: Record<string, unknown>;
  },
) {
  await ctx.db.insert('auditEvents', {
    eventId: crypto.randomUUID(),
    actorId: args.actorId,
    action: args.action,
    resourceType: args.resourceType,
    resourceId: args.resourceId,
    source: args.source,
    metadata: args.metadata,
    createdAt: Date.now(),
  });
}

async function ensureRelationship(
  ctx: any,
  args: {
    propertyId: any;
    userId: string;
    relationshipType: 'tenant' | 'landlord' | 'representative' | 'manager';
    permissions: readonly string[];
    authorizationSource: 'legacy' | 'invitation' | 'tenancy' | 'admin' | 'claim';
    legacyLeaseId: any;
    active: boolean;
    now: number;
  },
) {
  const existing = await ctx.db
    .query('propertyRelationships')
    .withIndex('by_property_user_type', (query: any) =>
      query
        .eq('propertyId', args.propertyId)
        .eq('userId', args.userId)
        .eq('relationshipType', args.relationshipType),
    )
    .first();

  if (existing) {
    const nextStatus = args.active ? 'active' : 'revoked';
    await ctx.db.patch(existing._id, {
      status: nextStatus,
      permissions: [...args.permissions],
      ...(args.active ? { revokedAt: undefined, validTo: undefined } : { revokedAt: existing.revokedAt || args.now, validTo: existing.validTo || args.now }),
      updatedAt: args.now,
    });
    return existing._id;
  }

  return ctx.db.insert('propertyRelationships', {
    propertyId: args.propertyId,
    userId: args.userId,
    relationshipType: args.relationshipType,
    status: args.active ? 'active' : 'revoked',
    permissions: [...args.permissions],
    authorizationSource: args.authorizationSource,
    legacyLeaseId: args.legacyLeaseId,
    validFrom: args.now,
    ...(!args.active ? { validTo: args.now, revokedAt: args.now } : {}),
    createdAt: args.now,
    updatedAt: args.now,
  });
}

async function ensureTenancyParty(
  ctx: any,
  args: {
    tenancyId: any;
    userId: string;
    role: 'tenant' | 'landlord' | 'sponsor';
    active: boolean;
    now: number;
  },
) {
  const existing = await ctx.db
    .query('tenancyParties')
    .withIndex('by_tenancy_user', (query: any) =>
      query.eq('tenancyId', args.tenancyId).eq('userId', args.userId),
    )
    .filter((query: any) => query.eq(query.field('role'), args.role))
    .first();

  if (existing) {
    await ctx.db.patch(existing._id, {
      role: args.role,
      status: args.active ? 'active' : 'ended',
      ...(args.active ? { validTo: undefined } : { validTo: existing.validTo || args.now }),
    });
    return existing._id;
  }

  return ctx.db.insert('tenancyParties', {
    tenancyId: args.tenancyId,
    userId: args.userId,
    role: args.role,
    status: args.active ? 'active' : 'ended',
    validFrom: args.now,
    ...(!args.active ? { validTo: args.now } : {}),
    createdAt: args.now,
  });
}

import {
  bindVerifiedLandlordToProperty,
  completePropertyDNATransfer,
  createPropertyDNAForLease,
  syncPropertyDNAFromLease,
} from './propertyWrite';

/**
 * Synchronizes a legacy lease mutation into Property DNA V2 records idempotently.
 * Preserves historical tenancies when a takeover completes (`TRANSFERRED`) and never
 * leaks previous tenants' private records into subsequent tenancies.
 */
export async function syncLegacyLeaseToPropertyV2(
  ctx: any,
  leaseId: any,
  options: {
    actorId?: string;
    action?: string;
    source?: string;
    incomingTenantUserId?: string;
  } = {},
) {
  const lease = await ctx.db.get(leaseId);
  if (!lease) return null;

  if (lease.status === 'TRANSFERRED' && options.incomingTenantUserId) {
    return completePropertyDNATransfer(ctx, lease, options.incomingTenantUserId);
  }

  const mapping = await ctx.db
    .query('legacyEntityMappings')
    .withIndex('by_legacy', (q: any) => q.eq('legacyKind', 'lease').eq('legacyId', String(lease._id)))
    .unique();

  if (!mapping) {
    const result = await createPropertyDNAForLease(ctx, lease);
    if (lease.landlordUserId) {
      await bindVerifiedLandlordToProperty(ctx, lease, lease.landlordUserId);
    }
    return result;
  }

  if (lease.landlordUserId) {
    await bindVerifiedLandlordToProperty(ctx, lease, lease.landlordUserId);
  }

  return syncPropertyDNAFromLease(ctx, lease);
}

export async function archivePropertyForDeletedLease(
  ctx: any,
  leaseId: any,
  actorId?: string,
) {
  const now = Date.now();
  const v2Listings = await ctx.db
    .query('propertyListings')
    .withIndex('by_legacy_lease', (query: any) => query.eq('legacyLeaseId', leaseId))
    .collect();
  for (const item of v2Listings) {
    await ctx.db.patch(item._id, { status: 'closed', updatedAt: now });
  }
  const property = await ctx.db
    .query('properties')
    .withIndex('by_legacy_lease', (query: any) => query.eq('legacyLeaseId', leaseId))
    .first();
  if (property) {
    await ctx.db.patch(property._id, { status: 'archived', updatedAt: now });
    await recordPropertyAudit(ctx, {
      actorId,
      action: 'property_archived_on_legacy_delete',
      resourceType: 'property',
      resourceId: String(property._id),
      source: 'property_sync_v2',
      metadata: { legacyLeaseId: String(leaseId) },
    });
  }
}
