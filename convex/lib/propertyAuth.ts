import type { QueryCtx, MutationCtx } from '../_generated/server';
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

export async function requirePropertyPermission(
  ctx: QueryCtx | MutationCtx,
  propertyId: any,
  permission: PropertyPermission,
) {
  const identity = await requireIdentity(ctx);
  const now = Date.now();
  const relationships = await ctx.db
    .query('propertyRelationships')
    .withIndex('by_property', (query) => query.eq('propertyId', propertyId))
    .collect();
  const relationship = relationships.find((candidate) =>
    candidate.userId === identity.subject &&
    candidate.status === 'active' &&
    !candidate.revokedAt &&
    candidate.validFrom <= now &&
    (!candidate.validTo || candidate.validTo > now) &&
    candidate.permissions.includes(permission),
  );
  if (!relationship) throw new Error('Forbidden');
  return { identity, relationship };
}
