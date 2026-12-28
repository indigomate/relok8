import { internalQuery } from './_generated/server';
import { v } from 'convex/values';
import { legacyListingStatus, minorUnits } from './lib/propertyIdentity';

/** Read-only, aggregate reconciliation for the legacy marketplace migration.
 * Run successive pages until isDone. No addresses, user IDs, or listing IDs
 * leave this internal query. */
export const comparePage = internalQuery({
  args: { cursor: v.optional(v.string()) },
  handler: async (ctx, { cursor }) => {
    const page = await ctx.db.query('leases').paginate({ cursor: cursor ?? null, numItems: 100 });
    const counts = {
      examined: 0,
      missingPropertyListing: 0,
      statusMismatch: 0,
      datesMismatch: 0,
      priceMismatch: 0,
      permissionMismatch: 0,
    };
    for (const lease of page.page) {
      counts.examined += 1;
      const listings = await ctx.db.query('propertyListings')
        .withIndex('by_legacy_lease', q => q.eq('legacyLeaseId', lease._id)).collect();
      const listing = listings.sort((a, b) => b.createdAt - a.createdAt)[0];
      if (!listing) {
        counts.missingPropertyListing += 1;
        continue;
      }
      if (listing.status !== legacyListingStatus(lease.status)) counts.statusMismatch += 1;
      if (listing.availableFrom !== lease.moveInDate || listing.leaseEndDate !== lease.leaseEndDate) counts.datesMismatch += 1;
      let pricesMatch = false;
      try {
        pricesMatch = listing.rentMinor === minorUnits(lease.monthlyRent) &&
          listing.depositMinor === minorUnits(lease.deposit) &&
          listing.czynszMinor === (lease.czynszAdmin === undefined ? undefined : minorUnits(lease.czynszAdmin)) &&
          listing.fixedBillsMinor === (lease.fixedBillsPLN === undefined ? undefined : minorUnits(lease.fixedBillsPLN));
      } catch {
        // Historical invalid money values are drift, not a reason to abort the page.
      }
      if (!pricesMatch) counts.priceMismatch += 1;
      if ((listing.advertisingPermission === true) !== (lease.placeState?.advertisingPermission === true)) counts.permissionMismatch += 1;
    }
    return { counts, isDone: page.isDone, nextCursor: page.isDone ? undefined : page.continueCursor };
  },
});
