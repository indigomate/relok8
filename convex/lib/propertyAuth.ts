import type { Id } from '../_generated/dataModel';
import { leaseHasEnded } from '../../src/utils/leaseTiming';
import type { QueryCtx, MutationCtx } from '../_generated/server';
import { hasCurrentRelationship } from './tenantHome';
import { requireIdentity } from './auth';

export type PropertyPermission =
  | 'view_property'
  | 'edit_property'
  | 'manage_listing'
  | 'view_applications'
  | 'decide_applications'
  | 'view_tenancy'
  | 'manage_handover'
  | 'manage_relationships';

export type WorkspaceRole = 'tenant' | 'landlord';

type TenancyAccessOptions = {
  role?: WorkspaceRole;
  /** Historical tenancy parties may still access their own archived documents. */
  allowHistorical?: boolean;
};

export async function requirePropertyPermission(
  ctx: QueryCtx | MutationCtx,
  propertyId: any,
  permission: PropertyPermission,
  role?: WorkspaceRole,
) {
  const identity = await requireIdentity(ctx);
  const now = Date.now();
  const profile = await ctx.db.query('profiles').withIndex('by_userId', q => q.eq('userId', identity.subject)).first();
  if (profile?.accountStatus === 'deleted') throw new Error('Forbidden');
  const property: any = await ctx.db.get(propertyId);
  if (!property || property.status === 'archived') throw new Error('Forbidden');
  const relationships = await ctx.db
    .query('propertyRelationships')
    .withIndex('by_property', (query) => query.eq('propertyId', propertyId))
    .collect();
  const candidates = relationships.filter((candidate) =>
    (!role || (role === 'tenant' ? candidate.relationshipType === 'tenant' : ['landlord', 'manager', 'representative'].includes(candidate.relationshipType))) &&
    candidate.userId === identity.subject &&
    candidate.status === 'active' &&
    !candidate.revokedAt &&
    candidate.validFrom <= now &&
    (!candidate.validTo || candidate.validTo > now) &&
    candidate.permissions.includes(permission),
  );
  // Try every valid relationship: dual-role accounts must not depend on insertion order.
  for (const relationship of candidates) {
    if (await hasCurrentRelationship(ctx, relationship)) return { identity, relationship, organizationMembership: null };
  }

  // Organization managers may operate the portfolio without a duplicate
  // per-property relationship row. The permission matrix is intentionally
  // conservative for agents/viewers.
  if (property.organizationId && role !== 'tenant') {
    const organization = await ctx.db.get(property.organizationId as Id<'organizations'>);
    if (organization?.status !== 'active') throw new Error('Forbidden');
    const membership: any = await ctx.db
      .query('organizationMembers')
      .withIndex('by_organization_user', (query) => query.eq('organizationId', property.organizationId).eq('userId', identity.subject))
      .unique();
    const rolePermissions: Record<string, PropertyPermission[]> = {
      owner: ['view_property', 'edit_property', 'manage_listing', 'view_applications', 'decide_applications', 'view_tenancy', 'manage_handover', 'manage_relationships'],
      admin: ['view_property', 'edit_property', 'manage_listing', 'view_applications', 'decide_applications', 'view_tenancy', 'manage_handover', 'manage_relationships'],
      manager: ['view_property', 'edit_property', 'manage_listing', 'view_applications', 'decide_applications', 'view_tenancy', 'manage_handover'],
      // Agents can publish and triage listings, but tenancy records stay
      // restricted to the tenant parties and portfolio managers.
      agent: ['view_property', 'manage_listing', 'view_applications'],
      viewer: ['view_property'],
    };
    if (membership?.status === 'active' && rolePermissions[membership.role]?.includes(permission)) {
      return {
        identity,
        relationship: {
          propertyId,
          userId: identity.subject,
          relationshipType: 'manager',
          status: 'active',
          permissions: rolePermissions[membership.role],
          validFrom: now,
        },
        organizationMembership: membership,
      };
    }
  }
  throw new Error('Forbidden');
}

/**
 * Resolve a tenancy only after checking both the property relationship and the
 * tenancy party boundary. Property-level permission alone is not sufficient:
 * callers must not be able to attach a document or maintenance ticket to a
 * different tenancy at the same address.
 */
export async function requireTenancyAccess(
  ctx: QueryCtx | MutationCtx,
  propertyId: any,
  tenancyId: any,
  options: TenancyAccessOptions = {},
) {
  const { identity, relationship } = await requirePropertyPermission(ctx, propertyId, 'view_tenancy', options.role);
  const tenancy: any = await ctx.db.get(tenancyId);
  if (!tenancy || tenancy.propertyId !== propertyId) throw new Error('Forbidden');

  const manager = ['landlord', 'manager', 'representative'].includes(relationship.relationshipType);
  if (manager) return { identity, relationship, tenancy, party: null };

  const parties = await ctx.db
    .query('tenancyParties')
    .withIndex('by_tenancy_user', (query) => query.eq('tenancyId', tenancyId).eq('userId', identity.subject))
    .collect();
  const now = Date.now();
  const party = parties.find(p => p.role === 'tenant' && p.validFrom <= now &&
    (options.allowHistorical || (p.status === 'active' && (!p.validTo || p.validTo > now))));
  if (!party || (!options.allowHistorical && (tenancy.status !== 'current' || leaseHasEnded(tenancy.endDate)))) throw new Error('Forbidden');
  return { identity, relationship, tenancy, party };
}

export async function requireTenancyBelongsToProperty(
  ctx: QueryCtx | MutationCtx,
  propertyId: any,
  tenancyId: any,
) {
  const tenancy: any = await ctx.db.get(tenancyId);
  if (!tenancy || tenancy.propertyId !== propertyId) throw new Error('Forbidden');
  return tenancy;
}
