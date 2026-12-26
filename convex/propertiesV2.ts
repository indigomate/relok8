import { hasCurrentRelationship } from './lib/tenantHome';
import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { requireIdentity, validateMoney } from './lib/auth';
import { requirePropertyPermission, requireTenancyAccess, requireTenancyBelongsToProperty } from './lib/propertyAuth';
import { requireOrganizationRole } from './organizations';
import { addressFingerprint, minorUnits } from './lib/propertyIdentity';
import { recordPropertyAudit, V2_LANDLORD_PERMISSIONS } from './lib/propertySync';
import { RELOK8_LAUNCH_PRICING } from '../src/config/pricing';
import { leaseHasEnded } from '../src/utils/leaseTiming';

async function activeWorkspaceRelationships(ctx: any, userId: string) {
  const now = Date.now();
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
  const existing = new Set(activeDirect.map((item: any) => String(item.propertyId)));
  const memberships: any[] = await ctx.db
    .query('organizationMembers')
    .withIndex('by_user', (builder: any) => builder.eq('userId', userId))
    .collect();
  const organizationRelationships: any[] = [];
  for (const membership of memberships.filter((item: any) => item.status === 'active')) {
    const properties: any[] = await ctx.db
      .query('properties')
      .withIndex('by_organization', (builder: any) => builder.eq('organizationId', membership.organizationId))
      .collect();
    for (const property of properties) {
      if (existing.has(String(property._id))) continue;
      existing.add(String(property._id));
      const permissions = membership.role === 'viewer'
        ? ['view_property']
        : membership.role === 'agent'
          ? ['view_property', 'manage_listing', 'view_applications']
          : ['view_property', 'edit_property', 'manage_listing', 'view_applications', 'decide_applications', 'view_tenancy', 'manage_handover', 'manage_relationships'];
      organizationRelationships.push({
        propertyId: property._id,
        userId,
        relationshipType: membership.role === 'viewer' || membership.role === 'agent' ? 'tenant' : 'manager',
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

/** Keep operational changes visible in the same notification stream as messages and approvals. */
async function notifyWorkspaceParticipants(
  ctx: any,
  propertyId: any,
  actorId: string,
  body: string,
  type = 'workspace',
) {
  const relationships = await ctx.db
    .query('propertyRelationships')
    .withIndex('by_property', (query: any) => query.eq('propertyId', propertyId))
    .collect();
  const now = Date.now();
  const recipients = [...new Set(
    relationships
      .filter((relationship: any) =>
        relationship.status === 'active' &&
        relationship.userId !== actorId &&
        relationship.validFrom <= now &&
        (!relationship.validTo || relationship.validTo > now),
      )
      .map((relationship: any) => relationship.userId),
  )];
  for (const recipient of recipients) {
    const id = crypto.randomUUID();
    await ctx.db.insert('domainRecords', {
      kind: 'notification',
      key: id,
      ownerId: recipient,
      placeId: String(propertyId),
      data: {
        id,
        userId: recipient,
        placeId: String(propertyId),
        type,
        body,
        createdAt: now,
        source: 'relok8_io_workspace',
      },
    });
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
      if (!property || property.status === 'archived') continue;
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
    role: v.optional(v.union(v.literal('tenant'), v.literal('landlord'), v.literal('all'))),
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
        (!args.role || args.role === 'all' ||
          (args.role === 'landlord'
            ? ['landlord', 'manager', 'representative'].includes(rel.relationshipType)
            : rel.relationshipType === 'tenant')),
      );

    const uniquePropertyIds = [...new Set(relationships.map((rel) => String(rel.propertyId)))];
    const items = await Promise.all(uniquePropertyIds.map(async (propIdStr) => {
      const rel = relationships.find((r) => String(r.propertyId) === propIdStr)!;
      const property: any = await ctx.db.get(rel.propertyId);
      if (!property || property.status === 'archived') return null;

      const isManager = ['landlord', 'manager', 'representative'].includes(rel.relationshipType);
      const tenancies = await ctx.db
        .query('tenancies')
        .withIndex('by_property', (query) => query.eq('propertyId', property._id))
        .collect();

      const memberParties = await ctx.db
        .query('tenancyParties')
        .withIndex('by_user', (query) => query.eq('userId', identity.subject))
        .collect();
      const memberTenancyIds = new Set(memberParties.map((p) => String(p.tenancyId)));

      // Historical tenant isolation: tenants only see tenancies they were explicitly party to.
      const visibleTenancies = tenancies.filter(
        (t) => isManager || memberTenancyIds.has(String(t._id)),
      );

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
          if (doc.uploadedByUserId === identity.subject) return true;
          if (doc.visibility === 'landlord_only') return isManager;
          if (doc.visibility === 'tenant_only') {
            return !isManager && (!doc.tenancyId || memberTenancyIds.has(String(doc.tenancyId)));
          }
          // tenancy_parties
          return isManager || (!!doc.tenancyId && memberTenancyIds.has(String(doc.tenancyId)));
        })
        .sort((a, b) => b.createdAt - a.createdAt);

      const ledgerEntries = (await ctx.db
        .query('paymentLedgerEntries')
        .withIndex('by_property', (query) => query.eq('propertyId', property._id))
        .collect())
        .filter((entry) =>
          isManager ||
          entry.payerUserId === identity.subject ||
          entry.recipientUserId === identity.subject ||
          (!!entry.tenancyId && memberTenancyIds.has(String(entry.tenancyId))),
        )
        .sort((a, b) => b.createdAt - a.createdAt);

      const listings = await ctx.db
        .query('propertyListings')
        .withIndex('by_property', (query) => query.eq('propertyId', property._id))
        .collect();

      return {
        property,
        relationship: rel,
        listings,
        tenancies: visibleTenancies.sort((a, b) => b.createdAt - a.createdAt),
        maintenance,
        documents,
        ledgerEntries,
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
      verificationStatus: 'pending',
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

export const createMaintenanceRequest = mutation({
  args: {
    propertyId: v.id('properties'),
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
    const { identity } = args.tenancyId
      ? await requireTenancyAccess(ctx, args.propertyId, args.tenancyId)
      : await requirePropertyPermission(ctx, args.propertyId, 'view_tenancy');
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
    const { identity, relationship } = await requirePropertyPermission(ctx, ticket.propertyId, 'manage_handover');
    if (!['landlord', 'manager', 'representative'].includes(relationship.relationshipType)) {
      throw new Error('Forbidden');
    }
    const now = Date.now();
    await ctx.db.patch(ticket._id, {
      status: args.status,
      ...(args.resolutionNotes !== undefined ? { resolutionNotes: args.resolutionNotes.trim().slice(0, 2000) } : {}),
      ...(args.status === 'resolved' || args.status === 'closed' ? { resolvedAt: now } : {}),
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
    );
    return { success: true };
  },
});

export const addPropertyDocument = mutation({
  args: {
    propertyId: v.id('properties'),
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
    visibility: v.union(v.literal('landlord_only'), v.literal('tenant_only'), v.literal('tenancy_parties')),
  },
  handler: async (ctx, args) => {
    const { identity, relationship } = args.tenancyId
      ? await requireTenancyAccess(ctx, args.propertyId, args.tenancyId, { allowHistorical: true })
      : await requirePropertyPermission(ctx, args.propertyId, 'view_tenancy');
    if (!args.title.trim() || args.title.length > 200) throw new Error('Invalid document title');
    if (args.visibility === 'landlord_only' && !['landlord', 'manager', 'representative'].includes(relationship.relationshipType)) {
      throw new Error('Forbidden');
    }
    if (args.storageUrl && !/^https:\/\//.test(args.storageUrl)) {
      throw new Error('Document URL must use HTTPS');
    }
    const now = Date.now();
    const id = await ctx.db.insert('propertyDocuments', {
      propertyId: args.propertyId,
      ...(args.tenancyId ? { tenancyId: args.tenancyId } : {}),
      uploadedByUserId: identity.subject,
      kind: args.kind,
      title: args.title.trim(),
      ...(args.notes?.trim() ? { notes: args.notes.trim().slice(0, 4000) } : {}),
      ...(args.storageUrl ? { storageUrl: args.storageUrl } : {}),
      visibility: args.visibility,
      createdAt: now,
    });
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
    );
    return id;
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
    const { identity, relationship } = await requirePropertyPermission(ctx, args.propertyId, 'manage_handover');
    if (!['landlord', 'manager', 'representative'].includes(relationship.relationshipType)) {
      throw new Error('Forbidden');
    }
    validateMoney(args.amountPLN, true, 100000);
    if (args.tenancyId) await requireTenancyBelongsToProperty(ctx, args.propertyId, args.tenancyId);
    if (!args.description.trim() || args.description.length > 300) throw new Error('Invalid ledger description');
    const idempotencyKey = args.idempotencyKey?.trim() || `ledger:${args.propertyId}:${args.kind}:${Date.now()}:${crypto.randomUUID()}`;
    const existing = await ctx.db
      .query('paymentLedgerEntries')
      .withIndex('by_idempotency', (query) => query.eq('idempotencyKey', idempotencyKey))
      .unique();
    if (existing) return existing._id;
    const now = Date.now();
    const id = await ctx.db.insert('paymentLedgerEntries', {
      propertyId: args.propertyId,
      ...(args.tenancyId ? { tenancyId: args.tenancyId } : {}),
      payerUserId: identity.subject,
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
    );
    return id;
  },
});
