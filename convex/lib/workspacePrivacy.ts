import { requirePropertyPermission, type WorkspaceRole } from './propertyAuth';

export const isWorkspaceManager = (relationship: any) =>
  ['landlord', 'manager', 'representative'].includes(relationship.relationshipType) &&
  relationship.permissions.includes('view_tenancy');

export function activeTenantParty(party: any, now = Date.now()) {
  return party.role === 'tenant' && party.status === 'active' && party.validFrom <= now &&
    (!party.validTo || party.validTo > now);
}

export function visibleDocument(doc: any, userId: string, manager: boolean, tenancyIds: Set<string>) {
  if (doc.visibility === 'landlord_only') return manager;
  if (doc.visibility === 'tenant_only') {
    return !manager && (doc.tenancyId ? tenancyIds.has(String(doc.tenancyId)) : doc.uploadedByUserId === userId);
  }
  return manager || (doc.tenancyId ? tenancyIds.has(String(doc.tenancyId)) : doc.uploadedByUserId === userId);
}

/** Recheck access when reading an alert: a handover/revocation must also revoke its private preview. */
export async function visibleWorkspaceNotification(ctx: any, data: any, userId: string) {
  if (data.source !== 'relok8_io_workspace') return true;
  if (!data.resourceId || !data.workspaceRole) return false; // Older alerts did not capture a safe audience.
  try {
    const resource = await ctx.db.get(data.resourceId);
    if (!resource || String(resource.propertyId) !== data.placeId) return false;
    const { relationship } = await requirePropertyPermission(ctx, resource.propertyId, 'view_tenancy', data.workspaceRole as WorkspaceRole);
    const manager = isWorkspaceManager(relationship);
    const parties = await ctx.db.query('tenancyParties').withIndex('by_user', (q: any) => q.eq('userId', userId)).collect();
    const tenancyIds = new Set<string>(parties.filter((p: any) => activeTenantParty(p)).map((p: any) => String(p.tenancyId)));
    if (data.type === 'document') return visibleDocument(resource, userId, manager, tenancyIds);
    if (data.type === 'payment' && resource.kind === 'landlord_subscription') return manager;
    return manager || (resource.tenancyId ? tenancyIds.has(String(resource.tenancyId)) : resource.reportedByUserId === userId);
  } catch { return false; }
}
