import type { Doc } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { leaseHasEnded } from '../../src/utils/leaseTiming';

/** Only the original, untransferred home can be prepared from a legacy listing. */
export async function inspectOwnerWorkspace(ctx: Pick<QueryCtx, 'db'>, lease: Doc<'leases'>) {
  if (!lease.ownerId || ['TRANSFERRED', 'LEASED'].includes(lease.status) || leaseHasEnded(lease.leaseEndDate)) {
    return { kind: 'blocked' } as const;
  }
  const mapping = await ctx.db.query('legacyEntityMappings')
    .withIndex('by_legacy', q => q.eq('legacyKind', 'lease').eq('legacyId', String(lease._id))).unique();
  const properties = await ctx.db.query('properties')
    .withIndex('by_legacy_lease', q => q.eq('legacyLeaseId', lease._id)).collect();
  const tenancies = await ctx.db.query('tenancies')
    .withIndex('by_legacy_lease', q => q.eq('legacyLeaseId', lease._id)).collect();
  if (!mapping && !properties.length && !tenancies.length) return { kind: 'missing' } as const;
  const property = properties[0];
  if (properties.length !== 1 || !mapping || mapping.targetId !== String(property._id) || property.status === 'archived') {
    return { kind: 'blocked' } as const;
  }
  // Never reuse a previous resident's tenancy, including after a handover.
  const propertyTenancies = await ctx.db.query('tenancies')
    .withIndex('by_property', q => q.eq('propertyId', property._id)).collect();
  const tenancy = tenancies[0];
  if (tenancies.length !== 1 || propertyTenancies.length !== 1 || tenancy.propertyId !== property._id) {
    return { kind: 'blocked' } as const;
  }
  const relationship = await ctx.db.query('propertyRelationships')
    .withIndex('by_property_user_type', q => q.eq('propertyId', property._id)
      .eq('userId', lease.ownerId!).eq('relationshipType', 'tenant')).unique();
  const parties = await ctx.db.query('tenancyParties')
    .withIndex('by_tenancy', q => q.eq('tenancyId', tenancy._id)).collect();
  const tenants = parties.filter(party => party.role === 'tenant');
  const party = tenants[0];
  if (!relationship || tenants.length !== 1 || party.userId !== lease.ownerId) {
    return { kind: 'blocked' } as const;
  }
  const now = Date.now();
  if (tenancy.status === 'current' && party.status === 'active' && party.validFrom <= now &&
      (!party.validTo || party.validTo > now) && relationship.status === 'active' && !relationship.revokedAt &&
      relationship.validFrom <= now && (!relationship.validTo || relationship.validTo > now) &&
      relationship.permissions.includes('view_tenancy')) {
    return { kind: 'ready' } as const;
  }
  // Legacy conversion created ended rows immediately for a vacant listing.
  // Match that exact initialization, not a later revocation or ended tenancy.
  if (tenancy.status === 'ended' && tenancy.updatedAt === tenancy.createdAt &&
      party.status === 'ended' && party.createdAt === tenancy.createdAt &&
      party.validFrom === party.createdAt && party.validTo === party.createdAt &&
      relationship.authorizationSource === 'legacy' && relationship.legacyLeaseId === lease._id &&
      relationship.status === 'revoked' && relationship.createdAt === tenancy.createdAt &&
      relationship.validFrom === relationship.createdAt && relationship.validTo === relationship.createdAt &&
      relationship.revokedAt === relationship.createdAt && relationship.updatedAt === relationship.createdAt) {
    return { kind: 'restore', tenancy, party, relationship, parties } as const;
  }
  return { kind: 'blocked' } as const;
}

/** Reconcile an explicit occupancy correction, preserving IDs and all history. */
export async function restoreInitialOwnerTenancy(ctx: Pick<MutationCtx, 'db'>, lease: Doc<'leases'>) {
  if (lease.occupancyStatus !== 'occupied') return;
  const state = await inspectOwnerWorkspace(ctx, lease);
  if (state.kind !== 'restore') return;
  const now = Date.now();
  await ctx.db.patch(state.tenancy._id, { status: 'current', updatedAt: now });
  await ctx.db.patch(state.party._id, { status: 'active', validTo: undefined });
  await ctx.db.patch(state.relationship._id, {
    status: 'active', validTo: undefined, revokedAt: undefined, updatedAt: now,
  });
  const landlord = state.parties.find(party => party.role === 'landlord' && party.userId === lease.landlordUserId);
  if (landlord?.status === 'ended' && landlord.validTo === landlord.createdAt) {
    await ctx.db.patch(landlord._id, { status: 'active', validTo: undefined });
  }
  await ctx.db.insert('auditEvents', {
    eventId: crypto.randomUUID(), actorId: lease.ownerId,
    action: 'current_occupancy_corrected', resourceType: 'property', resourceId: String(state.tenancy.propertyId),
    source: 'my_place', metadata: { legacyLeaseId: String(lease._id), tenancyId: String(state.tenancy._id) },
    createdAt: now,
  });
}
