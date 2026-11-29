import { query } from './_generated/server';
import { v } from 'convex/values';
import { requireIdentity } from './lib/auth';
import { requirePropertyPermission } from './lib/propertyAuth';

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
    const relationships = await ctx.db
      .query('propertyRelationships')
      .withIndex('by_user', (builder) => builder.eq('userId', identity.subject))
      .collect();
    const active = relationships.filter((item) => item.status === 'active' && !item.revokedAt);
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
    if (!listing || listing.status !== 'published') throw new Error('Listing unavailable');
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
