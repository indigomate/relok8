import { internalMutation } from './_generated/server';
import { v } from 'convex/values';

const eventType = v.union(
  v.literal('user.created'),
  v.literal('user.updated'),
  v.literal('user.deleted'),
);

export const processLifecycleEvent = internalMutation({
  args: {
    eventId: v.string(),
    eventType,
    eventTimestamp: v.number(),
    subject: v.string(),
    verifiedEmail: v.optional(v.string()),
    fullName: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const prior = await ctx.db
      .query('identityWebhookEvents')
      .withIndex('by_event', (query) => query.eq('eventId', args.eventId))
      .unique();
    if (prior) return { duplicate: true, outcome: prior.outcome };

    const profile = await ctx.db
      .query('profiles')
      .withIndex('by_userId', (query) => query.eq('userId', args.subject))
      .first();
    let outcome: 'processed' | 'ignored_stale' | 'ignored_deleted' = 'processed';

    if (args.eventType === 'user.deleted') {
      if (profile) {
        await ctx.db.patch(profile._id, {
          fullName: undefined,
          email: undefined,
          avatarUrl: undefined,
          phoneNumber: undefined,
          whatsappNumber: undefined,
          university: undefined,
          isVerified: false,
          accountStatus: 'deleted',
          dualWorkspaceTestAccount: false,
          identityUpdatedAt: Math.max(profile.identityUpdatedAt || 0, args.eventTimestamp),
          deletedAt: args.eventTimestamp,
          emailUnreadMessages: false,
          emailListingReminders: false,
          emailWeeklyDigest: false,
          marketingConsent: false,
          marketingUnsubscribedAt: args.eventTimestamp,
          digestCities: undefined,
          digestRoomTypes: undefined,
          digestMaxMonthlyRent: undefined,
        });
      }
      const ownedLeases = await ctx.db
        .query('leases')
        .withIndex('by_owner', (query) => query.eq('ownerId', args.subject))
        .collect();
      for (const lease of ownedLeases) {
        if (!['PAUSED', 'TRANSFERRED', 'LEASED'].includes(lease.status)) {
          await ctx.db.patch(lease._id, {
            status: 'PAUSED',
            isLocked: false,
            lockedUntil: undefined,
            lockedByUserId: undefined,
            reservedByName: undefined,
          });
        }
        const mappedListings = await ctx.db
          .query('propertyListings')
          .withIndex('by_legacy_lease', (query) => query.eq('legacyLeaseId', lease._id))
          .collect();
        for (const v2Listing of mappedListings) {
          if (v2Listing.status === 'published') {
            await ctx.db.patch(v2Listing._id, { status: 'paused', updatedAt: args.eventTimestamp });
          }
        }
      }
      const relationships = await ctx.db
        .query('propertyRelationships')
        .withIndex('by_user', (query) => query.eq('userId', args.subject))
        .collect();
      for (const rel of relationships) {
        if (rel.status === 'active' || rel.status === 'pending') {
          await ctx.db.patch(rel._id, {
            status: 'revoked',
            revokedAt: args.eventTimestamp,
            updatedAt: args.eventTimestamp,
          });
        }
      }
      const memberships = await ctx.db
        .query('organizationMembers')
        .withIndex('by_user', (query) => query.eq('userId', args.subject))
        .collect();
      for (const membership of memberships) {
        if (membership.status !== 'removed') {
          await ctx.db.patch(membership._id, {
            status: 'removed',
            removedAt: args.eventTimestamp,
            updatedAt: args.eventTimestamp,
          });
        }
      }
      const affectedOrganizationIds = new Set(memberships.map((membership) => String(membership.organizationId)));
      for (const organizationId of affectedOrganizationIds) {
        const normalizedOrganizationId = ctx.db.normalizeId('organizations', organizationId);
        if (!normalizedOrganizationId) continue;
        const organization = await ctx.db.get(normalizedOrganizationId);
        if (!organization || organization.status !== 'active') continue;
        const remainingMembers = await ctx.db
          .query('organizationMembers')
          .withIndex('by_organization', (query) => query.eq('organizationId', normalizedOrganizationId))
          .collect();
        const hasControlOwner = remainingMembers.some((member) => member.status === 'active' && ['owner', 'admin'].includes(member.role));
        if (!hasControlOwner) {
          await ctx.db.patch(normalizedOrganizationId, { status: 'suspended', updatedAt: args.eventTimestamp });
          await ctx.db.insert('auditEvents', {
            eventId: crypto.randomUUID(),
            action: 'organization_suspended_after_last_admin_deleted',
            resourceType: 'organization',
            resourceId: organizationId,
            source: 'clerk_user_deleted',
            createdAt: args.eventTimestamp,
          });
        }
      }
      const apiKeys = await ctx.db
        .query('apiKeys')
        .withIndex('by_owner', (query) => query.eq('ownerUserId', args.subject))
        .collect();
      for (const key of apiKeys) {
        if (key.status === 'active') await ctx.db.patch(key._id, { status: 'revoked', revokedAt: args.eventTimestamp });
      }
      const webhookEndpoints = await ctx.db
        .query('webhookEndpoints')
        .withIndex('by_owner', (query) => query.eq('ownerUserId', args.subject))
        .collect();
      for (const endpoint of webhookEndpoints) {
        if (endpoint.status === 'active') await ctx.db.patch(endpoint._id, { status: 'disabled', updatedAt: args.eventTimestamp });
      }
      const whatsappSubscriptions = await ctx.db
        .query('whatsappSubscriptions')
        .withIndex('by_user', (query) => query.eq('userId', args.subject))
        .collect();
      for (const subscription of whatsappSubscriptions) {
        if (subscription.active) await ctx.db.patch(subscription._id, { active: false, optedOutAt: args.eventTimestamp, updatedAt: args.eventTimestamp });
      }
      const pendingApplications = await ctx.db
        .query('domainRecords')
        .withIndex('by_owner', (query) => query.eq('kind', 'application').eq('ownerId', args.subject))
        .collect();
      for (const app of pendingApplications) {
        if (app.data?.status === 'requested') {
          await ctx.db.patch(app._id, {
            data: {
              ...app.data,
              status: 'withdrawn',
              reason: 'Account deleted',
              updatedAt: args.eventTimestamp,
            },
          });
        }
      }
      const issuedInvitations = await ctx.db
        .query('domainRecords')
        .withIndex('by_owner', (query) => query.eq('kind', 'invitation').eq('ownerId', args.subject))
        .collect();
      for (const invitation of issuedInvitations) {
        if (!invitation.data?.acceptedAt && !invitation.data?.revokedAt) {
          await ctx.db.patch(invitation._id, {
            data: { ...invitation.data, revokedAt: args.eventTimestamp, status: 'revoked' },
          });
        }
      }
    } else if (profile?.accountStatus === 'deleted') {
      outcome = 'ignored_deleted';
    } else if ((profile?.identityUpdatedAt || 0) > args.eventTimestamp) {
      outcome = 'ignored_stale';
    } else if (profile) {
      await ctx.db.patch(profile._id, {
        ...(args.verifiedEmail ? { email: args.verifiedEmail } : {}),
        ...(!profile.fullName && args.fullName ? { fullName: args.fullName } : {}),
        ...(args.avatarUrl ? { avatarUrl: args.avatarUrl } : {}),
        accountStatus: 'active',
        identityUpdatedAt: args.eventTimestamp,
        dualWorkspaceTestAccount: args.verifiedEmail === 'judymissi@gmail.com',
        deletedAt: undefined,
      });
    } else {
      await ctx.db.insert('profiles', {
        userId: args.subject,
        fullName: args.fullName,
        email: args.verifiedEmail,
        avatarUrl: args.avatarUrl,
        isVerified: false,
        role: 'member',
        accountStatus: 'active',
        identityUpdatedAt: args.eventTimestamp,
        dualWorkspaceTestAccount: args.verifiedEmail === 'judymissi@gmail.com',
        createdAt: args.eventTimestamp,
      });
    }

    await ctx.db.insert('identityWebhookEvents', {
      eventId: args.eventId,
      eventType: args.eventType,
      subject: args.subject,
      eventTimestamp: args.eventTimestamp,
      outcome,
      receivedAt: Date.now(),
    });
    return { duplicate: false, outcome };
  },
});
