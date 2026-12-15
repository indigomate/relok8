import { internalQuery } from './_generated/server';
import { v } from 'convex/values';

export const publicListingsForApi = internalQuery({
  args: {
    city: v.optional(v.string()),
    limit: v.number(),
  },
  handler: async (ctx, args) => {
    const cap = Math.max(1, Math.min(100, args.limit));
    const published = await ctx.db
      .query('propertyListings')
      .withIndex('by_status', (query) => query.eq('status', 'published'))
      .take(cap * 2);

    const results = [];
    for (const listing of published) {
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
      if (results.length >= cap) break;
    }
    return results;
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
        return {
          applicationId: String(app._id),
          listingTitle: lease?.title || 'Listing',
          city: lease?.city,
          status: app.data?.status,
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
