import { action, internalMutation, internalQuery, mutation, query } from './_generated/server';
import { internal } from './_generated/api';
import { v } from 'convex/values';
import { requireIdentity, validateMoney } from './lib/auth';
import { requirePropertyPermission } from './lib/propertyAuth';
import { normalizeVerifiedEmail, lookupClerkContact } from './lib/clerkIdentity';
import { requireEmptyHome } from './lib/tenantHome';
import { validLeaseDates, leaseHasEnded } from '../src/utils/leaseTiming';
import { recordPropertyAudit } from './lib/propertySync';
import { queueEmailDelivery } from './emails';
import { appOrigin } from './lib/appUrl';

export const invite = mutation({
  args: { propertyId: v.id('properties'), tenantEmail: v.string(), startDate: v.string(), endDate: v.string(), rentPLN: v.number(), depositPLN: v.number(), locale: v.optional(v.union(v.literal('en'), v.literal('pl'))) },
  handler: async (ctx, args) => {
    const { identity } = await requirePropertyPermission(ctx, args.propertyId, 'manage_relationships', 'landlord');
    const property = await ctx.db.get(args.propertyId);
    if (!property || property.legacyLeaseId) throw new Error('Use the listing handover for this home');
    const email = args.tenantEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw new Error('Enter a valid tenant email');
    if (email === normalizeVerifiedEmail(identity.email, identity.emailVerified)) throw new Error('You cannot invite yourself as tenant');
    if (!validLeaseDates(args.startDate, args.endDate) || leaseHasEnded(args.endDate)) throw new Error('Enter a current or future tenancy term');
    validateMoney(args.rentPLN, true, 100000);
    validateMoney(args.depositPLN, false, 100000);
    const tenancies = await ctx.db.query('tenancies').withIndex('by_property', q => q.eq('propertyId', args.propertyId)).collect();
    if (tenancies.some(t => t.status === 'current' && !leaseHasEnded(t.endDate))) throw new Error('This property already has a current tenant');
    const existing = await ctx.db.query('nativeTenancyInvitations').withIndex('by_property', q => q.eq('propertyId', args.propertyId)).collect();
    if (existing.some(i => i.status === 'pending' && i.expiresAt > Date.now() && !leaseHasEnded(i.endDate))) throw new Error('Cancel the pending invitation before sending another');
    const now = Date.now();
    const id = await ctx.db.insert('nativeTenancyInvitations', { propertyId: args.propertyId, landlordUserId: identity.subject, tenantEmail: email, status: 'pending', startDate: args.startDate, endDate: args.endDate, rentMinor: Math.round(args.rentPLN * 100), depositMinor: Math.round(args.depositPLN * 100), createdAt: now, expiresAt: now + 7 * 86400000 });
    await recordPropertyAudit(ctx, { actorId: identity.subject, action: 'native_tenancy_invited', resourceType: 'nativeTenancyInvitation', resourceId: String(id), source: 'relok8_io_os', metadata: { propertyId: String(args.propertyId) } });
    await queueEmailDelivery(ctx, { idempotencyKey: `native-tenancy:${String(id).replace(/[^A-Za-z0-9:_./-]/g, '_')}`, recipient: email, template: 'tenant_invitation', locale: args.locale || 'en', templateData: { listingTitle: property.title || 'your new home', city: property.city, ctaUrl: appOrigin() + (args.locale === 'pl' ? '/pl/place' : '/place') }, relatedId: String(id) });
    return id;
  },
});

export const cancel = mutation({
  args: { invitationId: v.id('nativeTenancyInvitations') },
  handler: async (ctx, args) => {
    const invitation = await ctx.db.get(args.invitationId);
    if (!invitation || invitation.status !== 'pending') throw new Error('Invitation unavailable');
    const { identity } = await requirePropertyPermission(ctx, invitation.propertyId, 'manage_relationships', 'landlord');
    if (identity.subject !== invitation.landlordUserId) throw new Error('Forbidden');
    await ctx.db.patch(invitation._id, { status: 'cancelled' });
  },
});

export const forProperty = query({
  args: { propertyId: v.id('properties') },
  handler: async (ctx, args) => {
    await requirePropertyPermission(ctx, args.propertyId, 'view_tenancy', 'landlord');
    return (await ctx.db.query('nativeTenancyInvitations').withIndex('by_property', q => q.eq('propertyId', args.propertyId)).collect()).filter(i => i.status === 'pending' && i.expiresAt > Date.now() && !leaseHasEnded(i.endDate)).map(i => ({ id: i._id, tenantEmail: i.tenantEmail, startDate: i.startDate, endDate: i.endDate, rentMinor: i.rentMinor, depositMinor: i.depositMinor }));
  },
});

export const mine = action({
  args: {},
  handler: async (ctx): Promise<any[]> => {
    const identity = await requireIdentity(ctx);
    const verified = await lookupClerkContact(identity.subject, process.env.CLERK_SECRET_KEY);
    if (!verified.ok) return [];
    return ctx.runQuery((internal as any).nativeTenancy.mineForVerifiedEmail, { email: verified.contact.email, subject: identity.subject });
  },
});

export const mineForVerifiedEmail = internalQuery({
  args: { email: v.string(), subject: v.string() },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    if (identity.subject !== args.subject) throw new Error('Forbidden');
    const profile = await ctx.db.query('profiles').withIndex('by_userId', q => q.eq('userId', identity.subject)).first();
    if (profile?.accountStatus === 'deleted') throw new Error('Forbidden');
    const invites = await ctx.db.query('nativeTenancyInvitations').withIndex('by_email', q => q.eq('tenantEmail', args.email)).collect();
    return Promise.all(invites.filter(i => i.status === 'pending' && i.expiresAt > Date.now() && !leaseHasEnded(i.endDate) && i.landlordUserId !== identity.subject).map(async i => {
      const property = await ctx.db.get(i.propertyId);
      return property && property.status === 'active' ? { id: i._id, property: { title: property.title, city: property.city, addressLine1: property.addressLine1 }, startDate: i.startDate, endDate: i.endDate, rentMinor: i.rentMinor, depositMinor: i.depositMinor } : null;
    })).then(rows => rows.filter(Boolean));
  },
});

export const accept = action({
  args: { invitationId: v.id('nativeTenancyInvitations'), confirmTerms: v.boolean() },
  handler: async (ctx, args): Promise<void> => {
    const identity = await requireIdentity(ctx);
    if (!args.confirmTerms) throw new Error('Review and confirm the tenancy terms');
    const verified = await lookupClerkContact(identity.subject, process.env.CLERK_SECRET_KEY);
    if (!verified.ok) throw new Error('A verified account email is required');
    await ctx.runMutation((internal as any).nativeTenancy.acceptVerified, { invitationId: args.invitationId, verifiedEmail: verified.contact.email });
  },
});

export const acceptVerified = internalMutation({
  args: { invitationId: v.id('nativeTenancyInvitations'), verifiedEmail: v.string() },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    if (identity.emailVerified === true && normalizeVerifiedEmail(identity.email, true) !== args.verifiedEmail.toLowerCase()) throw new Error('Forbidden');
    const profile = await ctx.db.query('profiles').withIndex('by_userId', q => q.eq('userId', identity.subject)).first();
    if (profile?.accountStatus === 'deleted') throw new Error('Forbidden');
    const invitation = await ctx.db.get(args.invitationId);
    if (!invitation || invitation.status !== 'pending' || invitation.expiresAt <= Date.now() || invitation.tenantEmail !== args.verifiedEmail.toLowerCase() || invitation.landlordUserId === identity.subject) throw new Error('Invitation unavailable');
    if (leaseHasEnded(invitation.endDate)) throw new Error('Invitation unavailable');
    const property = await ctx.db.get(invitation.propertyId);
    if (!property || property.status !== 'active' || property.legacyLeaseId) throw new Error('Property unavailable');
    await requireEmptyHome(ctx, identity.subject);
    const tenancies = await ctx.db.query('tenancies').withIndex('by_property', q => q.eq('propertyId', invitation.propertyId)).collect();
    if (tenancies.some(t => t.status === 'current' && !leaseHasEnded(t.endDate))) throw new Error('This property already has a tenant');
    const now = Date.now();
    const tenancyId = await ctx.db.insert('tenancies', { propertyId: invitation.propertyId, status: 'current', startDate: invitation.startDate, endDate: invitation.endDate, rentMinor: invitation.rentMinor, depositMinor: invitation.depositMinor, currency: 'PLN', createdAt: now, updatedAt: now });
    await ctx.db.insert('tenancyParties', { tenancyId, userId: identity.subject, role: 'tenant', status: 'active', validFrom: now, createdAt: now });
    await ctx.db.insert('tenancyParties', { tenancyId, userId: invitation.landlordUserId, role: 'landlord', status: 'active', validFrom: now, createdAt: now });
    await ctx.db.insert('propertyRelationships', { propertyId: invitation.propertyId, userId: identity.subject, relationshipType: 'tenant', status: 'active', permissions: ['view_property', 'view_tenancy'], authorizationSource: 'tenancy', validFrom: now, createdAt: now, updatedAt: now });
    await ctx.db.patch(invitation._id, { status: 'accepted', acceptedAt: now, acceptedByUserId: identity.subject });
    await recordPropertyAudit(ctx, { actorId: identity.subject, action: 'native_tenancy_accepted', resourceType: 'tenancy', resourceId: String(tenancyId), source: 'relok8_io_os', metadata: { propertyId: String(invitation.propertyId), invitationId: String(invitation._id) } });
    const notificationId = crypto.randomUUID();
    await ctx.db.insert('domainRecords', {
      kind: 'notification', key: notificationId, ownerId: invitation.landlordUserId,
      placeId: String(invitation.propertyId),
      data: {
        id: notificationId, userId: invitation.landlordUserId,
        placeId: String(invitation.propertyId), type: 'tenancy',
        body: 'Your tenant accepted the invitation. The tenancy is now connected.',
        source: 'relok8_io_workspace', workspaceRole: 'landlord', resourceId: tenancyId,
        actionUrl: `/os?role=landlord&from=place&property=${invitation.propertyId}`,
        createdAt: now,
      },
    });
    return tenancyId;
  },
});

export const myCurrentHome = query({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const parties = await ctx.db.query('tenancyParties').withIndex('by_user', q => q.eq('userId', identity.subject)).collect();
    const now = Date.now();
    for (const party of parties) {
      if (party.role !== 'tenant' || party.status !== 'active' || party.validFrom > now || (party.validTo && party.validTo <= now)) continue;
      const tenancy = await ctx.db.get(party.tenancyId);
      if (!tenancy || tenancy.legacyLeaseId || tenancy.status !== 'current' || leaseHasEnded(tenancy.endDate)) continue;
      try {
        await requirePropertyPermission(ctx, tenancy.propertyId, 'view_tenancy', 'tenant');
        const property = await ctx.db.get(tenancy.propertyId);
        if (property?.status === 'active') return { property: { id: property._id, title: property.title, city: property.city, addressLine1: property.addressLine1 }, tenancy: { startDate: tenancy.startDate, endDate: tenancy.endDate, rentMinor: tenancy.rentMinor, depositMinor: tenancy.depositMinor } };
      } catch { /* Revoked property access is not a home. */ }
    }
    return null;
  },
});
