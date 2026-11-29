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
