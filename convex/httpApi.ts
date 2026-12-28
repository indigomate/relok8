import { internalQuery } from './_generated/server';
import { v } from 'convex/values';
import { applicationNextAction, applicationReminderAt } from './lib/applicationTimeline';
import { housingTerms, sameHousingTerms } from './lib/listingTerms';
import { publicLeaseAvailability } from '../src/utils/leaseTiming';

export const publicListingsForApi = internalQuery({
  args: {
    city: v.optional(v.string()),
    limit: v.number(),
    cursor: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const cap = Math.max(1, Math.min(100, args.limit));
    const page = await ctx.db
      .query('propertyListings')
      .withIndex('by_status', (query) => query.eq('status', 'published'))
      // Keep the database page the same size as the public page. Filtering by
      // city requires a property join, so returning a partial page is safer
      // than over-fetching and advancing the cursor past unseen matches.
      .paginate({ numItems: cap, cursor: args.cursor ?? null });

    const results = [];
    for (const listing of page.page) {
      const property = await ctx.db.get(listing.propertyId);
      if (!property || property.status === 'archived') continue;
      if (args.city && property.city.toLowerCase() !== args.city.trim().toLowerCase()) continue;
      results.push({
        id: String(listing._id),
        propertyRef: property.publicRef,
        title: listing.title,
        city: property.city,
        kind: property.kind,
        roomType: listing.roomType || property.roomType,
        availableFrom: listing.availableFrom,
        leaseEndDate: listing.leaseEndDate,
        rentMinor: listing.rentMinor,
        depositMinor: listing.depositMinor,
        currency: listing.currency,
      });
    }
    return {
      items: results,
      nextCursor: page.isDone ? null : page.continueCursor,
    };
  },
});

export const healthSnapshot = internalQuery({
  args: {},
  handler: async (ctx) => {
    // Keep readiness cheap: this verifies that the Convex deployment can read
    // the two canonical domains without scanning customer data.
    await ctx.db.query('leases').take(1);
    await ctx.db.query('properties').take(1);
    return { database: 'ok' as const, checkedAt: new Date().toISOString() };
  },
});

export const onloUserApplicationSummary = internalQuery({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const myApps = await ctx.db
      .query('domainRecords')
      .withIndex('by_owner', (query) => query.eq('kind', 'application').eq('ownerId', args.userId))
      .collect();
    const ownedLeases = await ctx.db
      .query('leases')
      .withIndex('by_owner', (query) => query.eq('ownerId', args.userId))
      .collect();
    const landlordLeases = await ctx.db
      .query('leases')
      .withIndex('by_landlord_user', (query) => query.eq('landlordUserId', args.userId))
      .collect();

    const applicationSummaries = await Promise.all(
      myApps.slice(-10).map(async (app) => {
        const key = app.placeId ? ctx.db.normalizeId('leases', app.placeId) : null;
        const lease = key ? await ctx.db.get(key) : null;
        const status = app.data?.status === 'requested' && app.data?.expiresAt < Date.now() ? 'expired' : app.data?.status;
        const termsNeedReview = status === 'requested' && !!lease && !sameHousingTerms(app.data?.termsSnapshot, housingTerms(lease));
        const nextAction = lease ? applicationNextAction({ ...app.data, status }, 'applicant',
          !!lease.landlordUserId, publicLeaseAvailability(lease).requestable, termsNeedReview) : 'closed';
        return {
          applicationId: String(app._id),
          listingTitle: lease?.title || 'Listing',
          city: lease?.city,
          status,
          termsNeedReview,
          nextAction,
          suggestedFollowUpAt: applicationReminderAt(app.data, nextAction),
          confirmations: app.data?.confirmations,
          updatedAt: app.data?.updatedAt,
        };
      }),
    );

    return {
      submittedApplications: applicationSummaries,
      ownedListingsCount: ownedLeases.length,
      connectedLandlordPropertiesCount: landlordLeases.length,
    };
  },
});
