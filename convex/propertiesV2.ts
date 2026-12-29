import { activeTenantParty, isWorkspaceManager, visibleDocument } from './lib/workspacePrivacy';
import { hasCurrentRelationship } from './lib/tenantHome';
import { normalizeVerifiedEmail } from './lib/clerkIdentity';
import { internalMutation, mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { requireAdmin, requireIdentity, validateMoney } from './lib/auth';
import { requirePropertyPermission, requireTenancyAccess, requireTenancyBelongsToProperty } from './lib/propertyAuth';
import { requireOrganizationRole } from './organizations';
import { addressFingerprint, minorUnits } from './lib/propertyIdentity';
import { recordPropertyAudit, V2_LANDLORD_PERMISSIONS } from './lib/propertySync';
import { RELOK8_LAUNCH_PRICING } from '../src/config/pricing';
import { leaseHasEnded } from '../src/utils/leaseTiming';
import type { Id } from './_generated/dataModel';

const safeAttachmentName = (name: string) => name.replace(/[\\/"\x00-\x1f\x7f]/g, '').slice(0, 120) || 'document';

export async function activeWorkspaceRelationships(ctx: any, userId: string) {
  const now = Date.now();
  const profile = await ctx.db.query('profiles').withIndex('by_userId', (q: any) => q.eq('userId', userId)).first();
  if (profile?.accountStatus === 'deleted') return [];
  const direct = await ctx.db
    .query('propertyRelationships')
    .withIndex('by_user', (builder: any) => builder.eq('userId', userId))
    .collect();
  const candidates = direct.filter((item: any) =>
    item.status === 'active' &&
    !item.revokedAt &&
    item.validFrom <= now &&
    (!item.validTo || item.validTo > now),
  );
  const current = await Promise.all(candidates.map((rel: any) => hasCurrentRelationship(ctx, rel)));
  const activeDirect = candidates.filter((_: any, index: number) => current[index]);
  const memberships: any[] = await ctx.db
    .query('organizationMembers')
    .withIndex('by_user', (builder: any) => builder.eq('userId', userId))
    .collect();
  const organizationRelationships: any[] = [];
  for (const membership of memberships.filter((item: any) => item.status === 'active')) {
    const organization = await ctx.db.get(membership.organizationId);
    if (organization?.status !== 'active') continue;
    const properties: any[] = await ctx.db
      .query('properties')
      .withIndex('by_organization', (builder: any) => builder.eq('organizationId', membership.organizationId))
      .collect();
    for (const property of properties) {
      const permissions = membership.role === 'viewer'
        ? ['view_property']
        : membership.role === 'agent'
          ? ['view_property', 'manage_listing', 'view_applications']
          : membership.role === 'manager'
            ? ['view_property', 'edit_property', 'manage_listing', 'view_applications', 'decide_applications', 'view_tenancy', 'manage_handover']
            : ['view_property', 'edit_property', 'manage_listing', 'view_applications', 'decide_applications', 'view_tenancy', 'manage_handover', 'manage_relationships'];
      organizationRelationships.push({
        propertyId: property._id,
        userId,
        relationshipType: 'manager',
        status: 'active',
        permissions,
        authorizationSource: 'admin',
        validFrom: membership.createdAt,
        createdAt: membership.createdAt,
        updatedAt: membership.updatedAt,
      });
    }
  }
  return [...activeDirect, ...organizationRelationships] as any[];
}

/** Notifications obey the same property, role and tenancy boundaries as the record. */
async function notifyWorkspaceParticipants(ctx: any, propertyId: any, actorId: string, body: string, type: string, resourceId: any) {
  const resource = await ctx.db.get(resourceId);
  const relationships = await ctx.db.query('propertyRelationships')
    .withIndex('by_property', (q: any) => q.eq('propertyId', propertyId)).collect();
  const property = await ctx.db.get(propertyId);
  const members = property?.organizationId ? await ctx.db.query('organizationMembers')
    .withIndex('by_organization', (q: any) => q.eq('organizationId', property.organizationId)).collect() : [];
  const candidates = new Set<string>([...relationships.map((r: any) => r.userId), ...members.filter((m: any) => m.status === 'active').map((m: any) => m.userId)]);
  const now = Date.now();
  for (const recipient of candidates) {
    if (recipient === actorId) continue;
    const active = (await activeWorkspaceRelationships(ctx, recipient)).filter(r => String(r.propertyId) === String(propertyId) && r.permissions.includes('view_tenancy'));
    const parties = await ctx.db.query('tenancyParties').withIndex('by_user', (q: any) => q.eq('userId', recipient)).collect();
    const tenancyIds = new Set<string>(parties.filter((p: any) => activeTenantParty(p, now)).map((p: any) => String(p.tenancyId)));
    const roles = new Set<string>();
    for (const rel of active) {
      const manager = isWorkspaceManager(rel);
      const visible = type === 'document' ? visibleDocument(resource, recipient, manager, tenancyIds)
        : type === 'payment' && resource.kind === 'landlord_subscription' ? manager
        : manager || (resource.tenancyId ? tenancyIds.has(String(resource.tenancyId)) : resource.reportedByUserId === recipient);
      if (visible) roles.add(manager ? 'landlord' : 'tenant');
    }
    for (const workspaceRole of roles) {
      const id = crypto.randomUUID();
      await ctx.db.insert('domainRecords', { kind: 'notification', key: id, ownerId: recipient, placeId: String(propertyId),
        data: { id, userId: recipient, placeId: String(propertyId), type, body, createdAt: now,
          source: 'relok8_io_workspace', resourceId, workspaceRole,
          actionUrl: `${workspaceRole === 'tenant' ? '/place?' : '/os?role=landlord&from=place&'}property=${propertyId}&tab=${type === 'document' ? 'documents' : type === 'payment' ? 'ledger' : 'maintenance'}`,
        },
      });
    }
  }
}

export const getPrivate = query({
  args: { propertyId: v.id('properties') },
  handler: async (ctx, args) => {
    await requirePropertyPermission(ctx, args.propertyId, 'view_property');
    const property = await ctx.db.get(args.propertyId);
    if (!property || property.status === 'archived') throw new Error('Property unavailable');
    return property;
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const active = await activeWorkspaceRelationships(ctx, identity.subject);
    return Promise.all(active.map(async (relationship) => ({
      relationship,
      property: await ctx.db.get(relationship.propertyId),
    })));
  },
});

export const getPublicListing = query({
  args: { listingId: v.id('propertyListings') },
  handler: async (ctx, args) => {
    const listing = await ctx.db.get(args.listingId);
    if (!listing || listing.status !== 'published' || (listing.leaseEndDate && leaseHasEnded(listing.leaseEndDate))) throw new Error('Listing unavailable');
    const property = await ctx.db.get(listing.propertyId);
    if (!property || property.status !== 'active') throw new Error('Listing unavailable');
    return {
      id: listing._id,
      propertyRef: property.publicRef,
      title: listing.title,
      city: property.city,
      kind: property.kind,
      availableFrom: listing.availableFrom,
      rentMinor: listing.rentMinor,
      depositMinor: listing.depositMinor,
      currency: listing.currency,
      photos: listing.photos,
    };
  },
});

export const getPublicListingsCatalog = query({
  args: {
    city: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const cap = Math.max(1, Math.min(100, args.limit ?? 50));
    const published = await ctx.db
      .query('propertyListings')
      .withIndex('by_status', (query) => query.eq('status', 'published'))
      .take(cap * 2);

    const results = [];
    for (const listing of published) {
      const property = await ctx.db.get(listing.propertyId);
      if (!property || property.status !== 'active') continue;
      if (listing.leaseEndDate && leaseHasEnded(listing.leaseEndDate)) continue;
      if (
        args.city &&
        args.city !== 'All Poland' &&
        args.city !== 'Anywhere in Poland' &&
        property.city.toLowerCase() !== args.city.trim().toLowerCase()
      ) {
        continue;
      }
      results.push({
        id: listing._id,
        legacyLeaseId: listing.legacyLeaseId ? String(listing.legacyLeaseId) : undefined,
        propertyRef: property.publicRef,
        kind: property.kind,
        title: listing.title,
        city: property.city,
        roomType: listing.roomType || property.roomType,
        areaM2: listing.areaM2 || property.areaM2,
        availableFrom: listing.availableFrom,
        leaseEndDate: listing.leaseEndDate,
        rentMinor: listing.rentMinor,
        czynszMinor: listing.czynszMinor,
        depositMinor: listing.depositMinor,
        billsMode: listing.billsMode,
        fixedBillsMinor: listing.fixedBillsMinor,
        isFurnished: listing.isFurnished,
        meldunekAllowed: listing.meldunekAllowed,
        advertisingPermission: listing.advertisingPermission === true,
        currency: listing.currency,
        photos: listing.photos,
      });
      if (results.length >= cap) break;
    }
    return results;
  },
});

export const getWorkspaceOverview = query({
  args: {
    role: v.union(v.literal('tenant'), v.literal('landlord')),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    const now = Date.now();
    const relationships: any[] = (await activeWorkspaceRelationships(ctx, identity.subject))
      .filter((rel) =>
        rel.status === 'active' &&
        !rel.revokedAt &&
        rel.validFrom <= now &&
        (!rel.validTo || rel.validTo > now) &&
        (args.role === 'landlord'
          ? ['landlord', 'manager', 'representative'].includes(rel.relationshipType)
          : rel.relationshipType === 'tenant'),
      );

    const uniquePropertyIds = [...new Set(relationships.map((rel) => String(rel.propertyId)))];
    const items = await Promise.all(uniquePropertyIds.map(async (propIdStr) => {
      const rel = relationships.slice().sort((a, b) => b.permissions.length - a.permissions.length).find((r) => String(r.propertyId) === propIdStr)!;
      const property: any = await ctx.db.get(rel.propertyId);
      if (!property || property.status === 'archived') return null;

      const isManager = isWorkspaceManager(rel);
      const canViewTenancy = rel.permissions.includes('view_tenancy');
      const tenancies = await ctx.db
        .query('tenancies')
        .withIndex('by_property', (query) => query.eq('propertyId', property._id))
        .collect();

      const memberParties = await ctx.db
        .query('tenancyParties')
        .withIndex('by_user', (query) => query.eq('userId', identity.subject))
        .collect();
      const memberTenancyIds = new Set(memberParties.filter(p => p.role === 'tenant' && p.validFrom <= now).map((p) => String(p.tenancyId)));

      // Historical tenant isolation: tenants only see tenancies they were explicitly party to.
      const visibleTenancies = tenancies.filter(
        (t) => isManager || memberTenancyIds.has(String(t._id)),
      );

      const tenancyDetails = canViewTenancy ? await Promise.all(visibleTenancies.map(async t => {
        const parties = await ctx.db.query('tenancyParties').withIndex('by_tenancy', q => q.eq('tenancyId', t._id)).collect();
        const tenantNames = isManager ? await Promise.all(parties.filter(p => p.role === 'tenant').map(async p => {
          const profile = await ctx.db.query('profiles').withIndex('by_userId', q => q.eq('userId', p.userId)).first();
          return profile?.accountStatus !== 'deleted' ? profile?.fullName : undefined;
        })) : [];
        return { ...t, startDateIsTakeoverEstimate: !!t.legacyLeaseId && t._id === tenancies[0]?._id, tenantNames: tenantNames.filter(Boolean) };
      })) : [];

      const maintenance = (await ctx.db
        .query('maintenanceRequests')
        .withIndex('by_property', (query) => query.eq('propertyId', property._id))
        .collect())
        .filter((ticket) =>
          isManager ||
          ticket.reportedByUserId === identity.subject ||
          (ticket.tenancyId && memberTenancyIds.has(String(ticket.tenancyId))),
        )
        .sort((a, b) => b.createdAt - a.createdAt);

      const documents = (await ctx.db
        .query('propertyDocuments')
        .withIndex('by_property', (query) => query.eq('propertyId', property._id))
        .collect())
        .filter((doc) => {
          return visibleDocument(doc, identity.subject, isManager, memberTenancyIds);
        })
        .sort((a, b) => b.createdAt - a.createdAt);

      const ledgerEntries = (await ctx.db
        .query('paymentLedgerEntries')
        .withIndex('by_property', (query) => query.eq('propertyId', property._id))
        .collect())
        .filter((entry) =>
          isManager || (entry.kind !== 'landlord_subscription' && !!entry.tenancyId && memberTenancyIds.has(String(entry.tenancyId))),
        )
        .sort((a, b) => b.createdAt - a.createdAt);

      const listings = await ctx.db
        .query('propertyListings')
        .withIndex('by_property', (query) => query.eq('propertyId', property._id))
        .collect();

      return {
        property,
        relationship: rel,
        listings: isManager ? listings : listings.filter((listing) => listing.publisherUserId === identity.subject),
        tenancies: tenancyDetails.sort((a, b) => b.createdAt - a.createdAt),
        maintenance: canViewTenancy ? maintenance : [],
        documents: canViewTenancy ? documents : [],
        ledgerEntries: canViewTenancy ? ledgerEntries : [],
      };
    }));

    return items.filter(Boolean);
  },
});

export const createProperty = mutation({
  args: {
    organizationId: v.optional(v.id('organizations')),
    kind: v.union(v.literal('building'), v.literal('apartment'), v.literal('room'), v.literal('house'), v.literal('rental_unit')),
    parentPropertyId: v.optional(v.id('properties')),
    city: v.string(),
    district: v.optional(v.string()),
    title: v.string(),
    addressLine1: v.string(),
    postalCode: v.optional(v.string()),
    roomType: v.optional(v.string()),
    areaM2: v.optional(v.number()),
    floor: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    const profile = await ctx.db.query('profiles').withIndex('by_userId', q => q.eq('userId', identity.subject)).first();
    if (profile?.accountStatus === 'deleted') throw new Error('Forbidden');
    const hasLandlordRelationship = (await activeWorkspaceRelationships(ctx, identity.subject))
      .some((relationship) => ['landlord', 'manager', 'representative'].includes(relationship.relationshipType) &&
        relationship.permissions.some((permission: string) => ['edit_property', 'manage_relationships'].includes(permission)));
    const testWorkspace = normalizeVerifiedEmail(identity.email, identity.emailVerified) === 'judymissi@gmail.com' ||
      (identity.emailVerified !== false && (!identity.email || identity.email.toLowerCase() === profile?.email) && profile?.dualWorkspaceTestAccount === true);
    if (!profile?.landlordOnboardedAt && !hasLandlordRelationship && !testWorkspace && !args.organizationId && !args.parentPropertyId) {
      throw new Error('Set up your landlord workspace before registering a property');
    }
    if (!args.city.trim() || !args.addressLine1.trim() || !args.title.trim()) {
      throw new Error('City, title, and address are required');
    }
    if (args.parentPropertyId) {
      await requirePropertyPermission(ctx, args.parentPropertyId, 'edit_property');
    }
    if (args.organizationId) {
      await requireOrganizationRole(ctx, args.organizationId, 'manager');
    }
    const now = Date.now();
    const fingerprint = await addressFingerprint('PL', args.city, args.addressLine1);
    const duplicates = await ctx.db.query('properties').withIndex('by_address_fingerprint', q => q.eq('addressFingerprint', fingerprint)).collect();
    if (duplicates.some(item => item.status !== 'archived' && item.kind === args.kind)) throw new Error('This address already has a property record. Ask the current tenant for an invitation or contact support.');
    const propertyId = await ctx.db.insert('properties', {
      ...(args.organizationId ? { organizationId: args.organizationId } : {}),
      publicRef: `R8-${crypto.randomUUID()}`,
      kind: args.kind,
      ...(args.parentPropertyId ? { parentPropertyId: args.parentPropertyId } : {}),
      countryCode: 'PL',
      city: args.city.trim(),
      ...(args.district?.trim() ? { district: args.district.trim() } : {}),
      title: args.title.trim().slice(0, 160),
      addressLine1: args.addressLine1.trim().slice(0, 500),
      ...(args.postalCode?.trim() ? { postalCode: args.postalCode.trim().slice(0, 20) } : {}),
      ...(args.roomType?.trim() ? { roomType: args.roomType.trim() } : {}),
      ...(typeof args.areaM2 === 'number' && args.areaM2 > 0 ? { areaM2: args.areaM2 } : {}),
      ...(typeof args.floor === 'number' ? { floor: args.floor } : {}),
      addressFingerprint: fingerprint,
      status: 'active',
      verificationStatus: 'unverified',
      createdBy: identity.subject,
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert('propertyRelationships', {
      propertyId,
      userId: identity.subject,
      relationshipType: 'landlord',
      status: 'active',
      permissions: [...V2_LANDLORD_PERMISSIONS, 'edit_property', 'manage_listing'],
      authorizationSource: 'claim',
      validFrom: now,
      createdAt: now,
      updatedAt: now,
    });
    await recordPropertyAudit(ctx, {
      actorId: identity.subject,
      action: 'v2_property_created',
      resourceType: 'property',
      resourceId: String(propertyId),
      source: 'relok8_io_os',
      metadata: { kind: args.kind, city: args.city.trim() },
    });
    return propertyId;
  },
});

export const verificationRequest = query({
  args: { propertyId: v.id('properties') },
  handler: async (ctx, args) => {
    await requirePropertyPermission(ctx, args.propertyId, 'manage_relationships', 'landlord');
    return (await ctx.db.query('propertyVerificationRequests').withIndex('by_property', q => q.eq('propertyId', args.propertyId)).collect()).sort((a, b) => b.submittedAt - a.submittedAt)[0] || null;
  },
});

export const submitVerificationRequest = mutation({
  args: { propertyId: v.id('properties'), evidenceDocumentId: v.id('propertyDocuments') },
  handler: async (ctx, args) => {
    const { identity } = await requirePropertyPermission(ctx, args.propertyId, 'manage_relationships', 'landlord');
    const property = await ctx.db.get(args.propertyId);
    const document = await ctx.db.get(args.evidenceDocumentId);
    if (!property || property.status !== 'active' || property.verificationStatus === 'verified') throw new Error('Verification unavailable');
    if (!document || document.propertyId !== args.propertyId || document.visibility !== 'landlord_only' || !document.storageId || document.uploadedByUserId !== identity.subject) throw new Error('Upload private ownership evidence for this property first');
    const requests = await ctx.db.query('propertyVerificationRequests').withIndex('by_property', q => q.eq('propertyId', args.propertyId)).collect();
    if (requests.some(r => r.status === 'pending')) throw new Error('A review is already pending');
    const id = await ctx.db.insert('propertyVerificationRequests', { propertyId: args.propertyId, evidenceDocumentId: args.evidenceDocumentId, submittedByUserId: identity.subject, status: 'pending', submittedAt: Date.now() });
    await ctx.db.patch(args.propertyId, { verificationStatus: 'pending', updatedAt: Date.now() });
    await recordPropertyAudit(ctx, { actorId: identity.subject, action: 'property_verification_submitted', resourceType: 'property', resourceId: String(args.propertyId), source: 'relok8_io_os', metadata: { evidenceDocumentId: String(args.evidenceDocumentId) } });
    return id;
  },
});

export const verificationReviewQueue = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return ctx.db.query('propertyVerificationRequests').withIndex('by_status', q => q.eq('status', 'pending')).collect();
  },
});

export const reviewVerificationRequest = mutation({
  args: { requestId: v.id('propertyVerificationRequests'), approve: v.boolean(), note: v.string() },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const request = await ctx.db.get(args.requestId);
    if (!request || request.status !== 'pending' || args.note.trim().length < 5 || args.note.length > 2000) throw new Error('Review unavailable');
    const property = await ctx.db.get(request.propertyId);
    const evidence = await ctx.db.get(request.evidenceDocumentId);
    if (!property || property.status !== 'active' || !evidence?.storageId || evidence.propertyId !== property._id) throw new Error('Evidence unavailable');
    const now = Date.now();
    const relationships = await ctx.db.query('propertyRelationships').withIndex('by_property', q => q.eq('propertyId', property._id)).collect();
    const directAuthority = relationships.some(rel => rel.userId === request.submittedByUserId && rel.status === 'active' && !rel.revokedAt && rel.validFrom <= now && (!rel.validTo || rel.validTo > now) && ['landlord', 'manager', 'representative'].includes(rel.relationshipType) && rel.permissions.includes('manage_relationships'));
    const organization = property.organizationId ? await ctx.db.get(property.organizationId) : null;
    const membership = organization?.status === 'active' ? await ctx.db.query('organizationMembers').withIndex('by_organization_user', q => q.eq('organizationId', organization._id).eq('userId', request.submittedByUserId)).unique() : null;
    if (args.approve && !directAuthority && !(membership?.status === 'active' && ['owner', 'admin'].includes(membership.role))) throw new Error('The claimant no longer manages this property');
    if (args.approve) {
      const duplicates = await ctx.db.query('properties').withIndex('by_address_fingerprint', q => q.eq('addressFingerprint', property.addressFingerprint)).collect();
      if (duplicates.some(item => item._id !== property._id && item.kind === property.kind && item.verificationStatus === 'verified')) throw new Error('Another verified claim exists for this address');
    }
    await ctx.db.patch(request._id, { status: args.approve ? 'approved' : 'rejected', reviewNote: args.note.trim(), reviewedByUserId: admin.subject, reviewedAt: now });
    await ctx.db.patch(property._id, { verificationStatus: args.approve ? 'verified' : 'unverified', updatedAt: now });
    await recordPropertyAudit(ctx, { actorId: admin.subject, action: args.approve ? 'property_verification_approved' : 'property_verification_rejected', resourceType: 'property', resourceId: String(property._id), source: 'relok8_io_review', metadata: { requestId: String(request._id) } });
  },
});

export const createMaintenanceRequest = mutation({
  args: {
    propertyId: v.id('properties'),
    workspaceRole: v.optional(v.union(v.literal('tenant'), v.literal('landlord'))),
    tenancyId: v.optional(v.id('tenancies')),
    title: v.string(),
    description: v.string(),
    category: v.union(
      v.literal('plumbing'),
      v.literal('electrical'),
      v.literal('heating'),
      v.literal('appliances'),
      v.literal('access'),
      v.literal('general'),
    ),
    priority: v.union(v.literal('low'), v.literal('medium'), v.literal('high'), v.literal('urgent')),
  },
  handler: async (ctx, args) => {
    const { identity, relationship } = args.tenancyId
      ? await requireTenancyAccess(ctx, args.propertyId, args.tenancyId, { role: args.workspaceRole })
      : await requirePropertyPermission(ctx, args.propertyId, 'view_tenancy', args.workspaceRole);
    if (!args.tenancyId && !isWorkspaceManager(relationship)) throw new Error('An active tenancy is required');
    if (!args.title.trim() || args.title.length > 160 || !args.description.trim() || args.description.length > 4000) {
      throw new Error('Provide a concise title and issue description');
    }
    const now = Date.now();
    const id = await ctx.db.insert('maintenanceRequests', {
      propertyId: args.propertyId,
      ...(args.tenancyId ? { tenancyId: args.tenancyId } : {}),
      reportedByUserId: identity.subject,
      title: args.title.trim(),
      description: args.description.trim(),
      category: args.category,
      priority: args.priority,
      status: 'open',
      createdAt: now,
      updatedAt: now,
    });
    await recordPropertyAudit(ctx, {
      actorId: identity.subject,
      action: 'maintenance_request_created',
      resourceType: 'maintenanceRequest',
      resourceId: String(id),
      source: 'relok8_io_os',
      metadata: { propertyId: String(args.propertyId), priority: args.priority },
    });
    await notifyWorkspaceParticipants(
      ctx,
      args.propertyId,
      identity.subject,
      `Maintenance request: ${args.title.trim()}`,
      'maintenance',
      id,
    );
    return id;
  },
});

export const updateMaintenanceStatus = mutation({
  args: {
    requestId: v.id('maintenanceRequests'),
    status: v.union(v.literal('open'), v.literal('in_progress'), v.literal('scheduled'), v.literal('resolved'), v.literal('closed')),
    resolutionNotes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const ticket = await ctx.db.get(args.requestId);
    if (!ticket) throw new Error('Maintenance ticket not found');
    const { identity, relationship } = await requirePropertyPermission(ctx, ticket.propertyId, 'manage_handover', 'landlord');
    if (!['landlord', 'manager', 'representative'].includes(relationship.relationshipType)) {
      throw new Error('Forbidden');
    }
    const now = Date.now();
    await ctx.db.patch(ticket._id, {
      status: args.status,
      ...(args.resolutionNotes !== undefined ? { resolutionNotes: args.resolutionNotes.trim().slice(0, 2000) } : {}),
      resolvedAt: args.status === 'resolved' || args.status === 'closed' ? now : undefined,
      updatedAt: now,
    });
    await recordPropertyAudit(ctx, {
      actorId: identity.subject,
      action: 'maintenance_status_updated',
      resourceType: 'maintenanceRequest',
      resourceId: String(ticket._id),
      source: 'relok8_io_os',
      metadata: { status: args.status },
    });
    await notifyWorkspaceParticipants(
      ctx,
      ticket.propertyId,
      identity.subject,
      `Maintenance update: ${args.status.replace('_', ' ')}`,
      'maintenance',
      ticket._id,
    );
    return { success: true };
  },
});

export const addPropertyDocument = mutation({
  args: {
    propertyId: v.id('properties'),
    workspaceRole: v.optional(v.union(v.literal('tenant'), v.literal('landlord'))),
    tenancyId: v.optional(v.id('tenancies')),
    kind: v.union(
      v.literal('lease_agreement'),
      v.literal('cesja_addendum'),
      v.literal('handover_protocol'),
      v.literal('inventory'),
      v.literal('receipt'),
      v.literal('other'),
    ),
    title: v.string(),
    notes: v.optional(v.string()),
    storageUrl: v.optional(v.string()),
    storageId: v.optional(v.id('_storage')),
    fileName: v.optional(v.string()),
    visibility: v.union(v.literal('landlord_only'), v.literal('tenant_only'), v.literal('tenancy_parties')),
  },
  handler: async (ctx, args) => {
    const { identity, relationship } = args.tenancyId
      ? await requireTenancyAccess(ctx, args.propertyId, args.tenancyId, { allowHistorical: true, role: args.workspaceRole })
      : await requirePropertyPermission(ctx, args.propertyId, 'view_tenancy', args.workspaceRole);
    if (!args.tenancyId && !isWorkspaceManager(relationship)) throw new Error('An active tenancy is required');
    if (!args.title.trim() || args.title.length > 200) throw new Error('Invalid document title');
    if (args.visibility === 'landlord_only' && !['landlord', 'manager', 'representative'].includes(relationship.relationshipType)) {
      throw new Error('Forbidden');
    }
    if (args.storageUrl) throw new Error('Upload the file to the private workspace');
    if (args.storageId) {
      const file = await ctx.db.system.get(args.storageId);
      if (!file || !['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.contentType || '') || file.size > 10_000_000) throw new Error('Use a PDF or image under 10 MB');
      const upload = await ctx.db.query('privateDocumentUploads').withIndex('by_storage', q => q.eq('storageId', args.storageId!)).unique();
      if (!upload || upload.ownerUserId !== identity.subject || upload.propertyId !== args.propertyId || upload.documentId) throw new Error('File unavailable');
    }
    const now = Date.now();
    const id = await ctx.db.insert('propertyDocuments', {
      propertyId: args.propertyId,
      ...(args.tenancyId ? { tenancyId: args.tenancyId } : {}),
      uploadedByUserId: identity.subject,
      kind: args.kind,
      title: args.title.trim(),
      ...(args.notes?.trim() ? { notes: args.notes.trim().slice(0, 4000) } : {}),
      ...(args.storageId ? { storageId: args.storageId, fileName: safeAttachmentName(args.fileName || 'document') } : {}),
      visibility: args.visibility,
      createdAt: now,
    });
    if (args.storageId) {
      const upload = await ctx.db.query('privateDocumentUploads').withIndex('by_storage', q => q.eq('storageId', args.storageId!)).unique();
      if (upload) await ctx.db.patch(upload._id, { documentId: id });
    }
    await recordPropertyAudit(ctx, {
      actorId: identity.subject,
      action: 'property_document_added',
      resourceType: 'propertyDocument',
      resourceId: String(id),
      source: 'relok8_io_os',
      metadata: { propertyId: String(args.propertyId), kind: args.kind, visibility: args.visibility },
    });
    await notifyWorkspaceParticipants(
      ctx,
      args.propertyId,
      identity.subject,
      `New document: ${args.title.trim()}`,
      'document',
      id,
    );
    return id;
  },
});

export const generatePrivateDocumentUploadUrl = mutation({
  args: { propertyId: v.id('properties'), workspaceRole: v.union(v.literal('tenant'), v.literal('landlord')) },
  handler: async (ctx, args) => {
    await requirePropertyPermission(ctx, args.propertyId, 'view_tenancy', args.workspaceRole);
    return ctx.storage.generateUploadUrl();
  },
});

export const claimPrivateDocumentUpload = mutation({
  args: { propertyId: v.id('properties'), workspaceRole: v.union(v.literal('tenant'), v.literal('landlord')), storageId: v.id('_storage') },
  handler: async (ctx, args) => {
    const { identity } = await requirePropertyPermission(ctx, args.propertyId, 'view_tenancy', args.workspaceRole);
    const file = await ctx.db.system.get(args.storageId);
    if (!file || !['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.contentType || '') || file.size > 10_000_000) throw new Error('Use a PDF or image under 10 MB');
    const existing = await ctx.db.query('privateDocumentUploads').withIndex('by_storage', q => q.eq('storageId', args.storageId)).unique();
    if (existing) throw new Error('File already claimed');
    await ctx.db.insert('privateDocumentUploads', { storageId: args.storageId, propertyId: args.propertyId, ownerUserId: identity.subject, createdAt: Date.now() });
  },
});

export const issuePrivateDocumentDownload = mutation({
  args: { documentId: v.id('propertyDocuments'), workspaceRole: v.union(v.literal('tenant'), v.literal('landlord')) },
  handler: async (ctx, args) => {
    const doc = await ctx.db.get(args.documentId);
    if (!doc?.storageId) throw new Error('File unavailable');
    const { identity, relationship } = await requirePropertyPermission(ctx, doc.propertyId, 'view_tenancy', args.workspaceRole);
    const parties = await ctx.db.query('tenancyParties').withIndex('by_user', q => q.eq('userId', identity.subject)).collect();
    const tenancyIds = new Set(parties.filter(p => p.role === 'tenant' && p.validFrom <= Date.now()).map(p => String(p.tenancyId)));
    if (!visibleDocument(doc, identity.subject, isWorkspaceManager(relationship), tenancyIds)) throw new Error('Forbidden');
    const token = crypto.randomUUID() + crypto.randomUUID();
    await ctx.db.insert('domainRecords', { kind: 'private_document_download', key: token, ownerId: identity.subject, data: { storageId: doc.storageId, documentId: doc._id, expiresAt: Date.now() + 60_000 } });
    return token;
  },
});

export const removePropertyDocument = mutation({
  args: { documentId: v.id('propertyDocuments'), workspaceRole: v.union(v.literal('tenant'), v.literal('landlord')) },
  handler: async (ctx, args) => {
    const doc = await ctx.db.get(args.documentId);
    if (!doc) throw new Error('Document unavailable');
    const { identity } = await requirePropertyPermission(ctx, doc.propertyId, 'view_tenancy', args.workspaceRole);
    if (doc.uploadedByUserId !== identity.subject) throw new Error('Only the uploader can remove this document');
    const reviews = await ctx.db.query('propertyVerificationRequests').withIndex('by_property', q => q.eq('propertyId', doc.propertyId)).collect();
    if (reviews.some(review => review.evidenceDocumentId === doc._id)) throw new Error('This document is part of an ownership review');
    await ctx.db.delete(doc._id);
    if (doc.storageId) {
      const upload = await ctx.db.query('privateDocumentUploads').withIndex('by_storage', q => q.eq('storageId', doc.storageId!)).unique();
      if (upload) await ctx.db.delete(upload._id);
      await ctx.storage.delete(doc.storageId);
    }
    await recordPropertyAudit(ctx, { actorId: identity.subject, action: 'property_document_removed', resourceType: 'propertyDocument', resourceId: String(doc._id), source: 'relok8_io_os', metadata: { propertyId: String(doc.propertyId) } });
  },
});

export const consumePrivateDocumentDownload = internalMutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const record = await ctx.db.query('domainRecords').withIndex('by_key', q => q.eq('kind', 'private_document_download').eq('key', args.token)).unique();
    if (!record || record.data.expiresAt < Date.now()) return null;
    await ctx.db.delete(record._id);
    const doc = await ctx.db.get(record.data.documentId as Id<'propertyDocuments'>);
    if (!doc?.storageId || doc.storageId !== record.data.storageId) return null;
    return { storageId: record.data.storageId as string, fileName: safeAttachmentName(String(doc.fileName || 'document')) };
  },
});

/** Schedules an accounting/billing obligation record in the Relok8 Pay ledger without charging a card. */
export const recordRentScheduleEntry = mutation({
  args: {
    propertyId: v.id('properties'),
    tenancyId: v.optional(v.id('tenancies')),
    kind: v.union(v.literal('reservation_fee'), v.literal('landlord_subscription'), v.literal('rent'), v.literal('deposit')),
    amountPLN: v.number(),
    dueDate: v.optional(v.string()),
    description: v.string(),
    idempotencyKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { identity, relationship } = await requirePropertyPermission(ctx, args.propertyId, 'manage_handover', 'landlord');
    if (!['landlord', 'manager', 'representative'].includes(relationship.relationshipType)) {
      throw new Error('Forbidden');
    }
    validateMoney(args.amountPLN, true, 100000);
    if (args.dueDate && (!/^\d{4}-\d{2}-\d{2}$/.test(args.dueDate) || !Number.isFinite(Date.parse(args.dueDate)) || new Date(args.dueDate).toISOString().slice(0, 10) !== args.dueDate)) throw new Error('Invalid due date');
    if (args.tenancyId) await requireTenancyBelongsToProperty(ctx, args.propertyId, args.tenancyId);
    if (!args.description.trim() || args.description.length > 300) throw new Error('Invalid ledger description');
    const idempotencyKey = args.idempotencyKey?.trim() || `ledger:${args.propertyId}:${args.kind}:${Date.now()}:${crypto.randomUUID()}`;
    const existing = await ctx.db
      .query('paymentLedgerEntries')
      .withIndex('by_idempotency', (query) => query.eq('idempotencyKey', idempotencyKey))
      .unique();
    if (existing) {
      if (existing.propertyId !== args.propertyId || existing.tenancyId !== args.tenancyId || existing.kind !== args.kind || existing.amountMinor !== minorUnits(args.amountPLN) || existing.dueDate !== args.dueDate || existing.description !== args.description.trim()) throw new Error('This request key has already been used for a different entry');
      return existing._id;
    }
    const now = Date.now();
    const parties = args.tenancyId ? await ctx.db.query('tenancyParties').withIndex('by_tenancy', q => q.eq('tenancyId', args.tenancyId!)).collect() : [];
    const payer = args.kind === 'landlord_subscription' ? identity.subject : parties.find(p => activeTenantParty(p))?.userId;
    const id = await ctx.db.insert('paymentLedgerEntries', {
      propertyId: args.propertyId,
      ...(args.tenancyId ? { tenancyId: args.tenancyId } : {}),
      ...(payer ? { payerUserId: payer } : {}),
      ...(args.kind === 'rent' || args.kind === 'deposit' ? { recipientUserId: identity.subject } : {}),
      kind: args.kind,
      direction: 'debit',
      amountMinor: minorUnits(args.amountPLN),
      currency: RELOK8_LAUNCH_PRICING.currency,
      status: 'awaiting_provider',
      ...(args.dueDate ? { dueDate: args.dueDate } : {}),
      description: args.description.trim(),
      idempotencyKey,
      createdAt: now,
      updatedAt: now,
    });
    await recordPropertyAudit(ctx, {
      actorId: identity.subject,
      action: 'ledger_entry_scheduled',
      resourceType: 'paymentLedgerEntry',
      resourceId: String(id),
      source: 'relok8_pay_ledger',
      metadata: { kind: args.kind, amountMinor: minorUnits(args.amountPLN), checkoutEnabled: false },
    });
    await notifyWorkspaceParticipants(
      ctx,
      args.propertyId,
      identity.subject,
      `Ledger update: ${args.description.trim()}`,
      'payment',
      id,
    );
    return id;
  },
});
