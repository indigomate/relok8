import type { Id } from '../_generated/dataModel';
import type { QueryCtx } from '../_generated/server';
import { leaseHasEnded } from '../../src/utils/leaseTiming';

async function activeTenant(ctx: Pick<QueryCtx, 'db'>, propertyId: Id<'properties'>, userId: string) {
  const relationship = await ctx.db
    .query('propertyRelationships')
    .withIndex('by_property_user_type', (q) =>
      q.eq('propertyId', propertyId).eq('userId', userId).eq('relationshipType', 'tenant'),
    )
    .unique();
  const now = Date.now();
  return (
    !!relationship &&
    relationship.status === 'active' &&
    relationship.permissions.includes('view_tenancy') &&
    !relationship.revokedAt &&
    relationship.validFrom <= now &&
    (!relationship.validTo || relationship.validTo > now)
  );
}

export async function hasTenantWorkspace(ctx: Pick<QueryCtx, 'db'>, leaseId: Id<'leases'>, userId: string) {
  const property = await ctx.db
    .query('properties')
    .withIndex('by_legacy_lease', (q) => q.eq('legacyLeaseId', leaseId))
    .first();
  if (!property || property.status === 'archived' || !await activeTenant(ctx, property._id, userId)) return false;
  return hasCurrentRelationship(ctx, { userId, propertyId: property._id, legacyLeaseId: leaseId, relationshipType: 'tenant' });
}

// A paused listing still occupies the tenant's slot. A completed handover belongs
// to the incoming tenant, even though its historical listing keeps its author.
export async function tenantHome(ctx: Pick<QueryCtx, 'db'>, userId: string) {
  const owned = await ctx.db
    .query('leases')
    .withIndex('by_owner', (q) => q.eq('ownerId', userId))
    .order('desc')
    .filter((q) => q.neq(q.field('status'), 'TRANSFERRED'))
    .first();
  if (owned) return { lease: owned, owner: true };

  const parties = await ctx.db
    .query('tenancyParties')
    .withIndex('by_user', (q) => q.eq('userId', userId))
    .order('desc')
    .collect();
  const now = Date.now();
  for (const party of parties) {
    if (
      party.role !== 'tenant' ||
      party.status !== 'active' ||
      party.validFrom > now ||
      (party.validTo && party.validTo <= now)
    )
      continue;
    const tenancy = await ctx.db.get(party.tenancyId);
    if (!tenancy?.legacyLeaseId || tenancy.status !== 'current' || leaseHasEnded(tenancy.endDate)) continue;
    if (!(await activeTenant(ctx, tenancy.propertyId, userId))) continue;
    const lease = await ctx.db.get(tenancy.legacyLeaseId);
    if (lease?.status === 'TRANSFERRED') return { lease, owner: false };
  }
  return null;
}

export async function requireEmptyHome(ctx: Pick<QueryCtx, 'db'>, userId: string, message = 'You already have a home. Manage it in My Place.') {
  // Read the same indexed range in the write transaction so concurrent creates conflict.
  if (await tenantHome(ctx, userId)) throw new Error(message);
  const parties = await ctx.db.query('tenancyParties').withIndex('by_user', q => q.eq('userId', userId)).collect();
  const now = Date.now();
  for (const party of parties) {
    if (party.role !== 'tenant' || party.status !== 'active' || party.validFrom > now || (party.validTo && party.validTo <= now)) continue;
    const tenancy = await ctx.db.get(party.tenancyId);
    if (tenancy && !tenancy.legacyLeaseId && tenancy.status === 'current' && !leaseHasEnded(tenancy.endDate)) throw new Error(message);
  }
}

// A legacy listing retains its author for enquiry history. After handover only
// the active tenancy and its matching property relationship authorize home chat.
export async function homeTenantId(ctx: Pick<QueryCtx, 'db'>, lease: {
  _id: Id<'leases'>; status?: string; ownerId?: string;
}) {
  if (lease.status !== 'TRANSFERRED') return lease.ownerId;
  const tenancy = await ctx.db.query('tenancies')
    .withIndex('by_legacy_lease', q => q.eq('legacyLeaseId', lease._id))
    .filter(q => q.eq(q.field('status'), 'current')).unique();
  if (!tenancy || leaseHasEnded(tenancy.endDate)) return;
  const now = Date.now();
  const parties = await ctx.db.query('tenancyParties')
    .withIndex('by_tenancy', q => q.eq('tenancyId', tenancy._id)).collect();
  const tenant = parties.find(p => p.role === 'tenant' && p.status === 'active' &&
    p.validFrom <= now && (!p.validTo || p.validTo > now));
  if (tenant && await activeTenant(ctx, tenancy.propertyId, tenant.userId)) return tenant.userId;
}

// Older handovers ended the tenancy but left its property relationship active.
export async function hasCurrentRelationship(ctx: Pick<QueryCtx, 'db'>, rel: {
  relationshipType: string; userId: string; propertyId?: Id<'properties'>; legacyLeaseId?: Id<'leases'>;
}) {
  if (rel.relationshipType !== 'tenant') return true;
  const propertyId = rel.propertyId;
  if (!propertyId) return false;
  if (rel.legacyLeaseId) {
    const lease = await ctx.db.get(rel.legacyLeaseId);
    if (!lease || lease.status === 'LEASED' || leaseHasEnded(lease.leaseEndDate)) return false;
    if (lease.status !== 'TRANSFERRED' && lease.ownerId !== rel.userId) return false;
  }
  // An old property relationship must not keep private records accessible after
  // the tenancy or the tenant's individual membership has ended.
  const now = Date.now();
  const tenancies = await ctx.db.query('tenancies').withIndex('by_property', q => q.eq('propertyId', propertyId)).collect();
  for (const tenancy of tenancies) {
    if (tenancy.legacyLeaseId !== rel.legacyLeaseId || tenancy.status !== 'current' || leaseHasEnded(tenancy.endDate)) continue;
    const parties = await ctx.db.query('tenancyParties').withIndex('by_tenancy_user', q => q.eq('tenancyId', tenancy._id).eq('userId', rel.userId)).collect();
    if (parties.some(p => p.role === 'tenant' && p.status === 'active' && p.validFrom <= now && (!p.validTo || p.validTo > now))) return true;
  }
  return false;
}
