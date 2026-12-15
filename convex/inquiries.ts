import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireIdentity, requireSelf, isLandlord, requireTrustedDisplayName } from "./lib/auth";
import { consume } from './domain';
import { leaseHasEnded, validLeaseDates } from '../src/utils/leaseTiming';
async function canRead(ctx: any, identity: any, inquiry: any) {
  if (inquiry.userId === identity.subject) return true;
  const id = ctx.db.normalizeId("leases", inquiry.listingId);
  const lease = id ? await ctx.db.get(id) : null;
  return lease?.ownerId === identity.subject || (lease ? isLandlord(lease, identity) : false);
}
export const getInquiries = query({
  args: { listingId: v.optional(v.string()), userId: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const identity = await requireSelf(ctx, args.userId);
    if (args.listingId) {
      const records = await ctx.db
        .query("inquiries")
        .withIndex("by_listingId", (q) => q.eq("listingId", args.listingId!))
        .collect();
      const allowed = await Promise.all(records.map(async (r) => (await canRead(ctx, identity, r) ? r : null)));
      return allowed.filter((r) => r !== null);
    }

    const [mine, ownedLeases, landlordLeases] = await Promise.all([
      ctx.db.query("inquiries").withIndex("by_userId", (q) => q.eq("userId", identity.subject)).collect(),
      ctx.db.query("leases").withIndex("by_owner", (q) => q.eq("ownerId", identity.subject)).collect(),
      ctx.db.query("leases").withIndex("by_landlord_user", (q) => q.eq("landlordUserId", identity.subject)).collect(),
    ]);
    const leaseIds = [...new Set([...ownedLeases, ...landlordLeases].map((lease) => String(lease._id)))];
    const listingInquiries = await Promise.all(
      leaseIds.map((listingId) =>
        ctx.db.query("inquiries").withIndex("by_listingId", (q) => q.eq("listingId", listingId)).collect(),
      ),
    );
    const deduped = new Map<string, any>();
    for (const row of [...mine, ...listingInquiries.flat()]) {
      deduped.set(String(row._id), row);
    }
    const allowed = await Promise.all([...deduped.values()].map(async (r) => (await canRead(ctx, identity, r) ? r : null)));
    return allowed.filter((r) => r !== null);
  },
});
export const sendInquiry = mutation({
  args: { listingId: v.string(), userId: v.optional(v.string()), tenantName: v.string(), tenantEmail: v.string(), message: v.string() },
  handler: async (ctx, args) => {
    const identity = await requireSelf(ctx, args.userId);
    await consume(ctx, identity, 'legacy-inquiry', 10);
    if (!args.message.trim() || args.message.length > 10_000) throw new Error("Invalid inquiry");
    const id = ctx.db.normalizeId("leases", args.listingId);
    const lease = id ? await ctx.db.get(id) : null;
    if (!lease) throw new Error("Listing not found");
    if (lease.ownerId === identity.subject || isLandlord(lease, identity)) throw new Error('You cannot inquire about your own listing');
    if (!validLeaseDates(lease.moveInDate, lease.leaseEndDate) || leaseHasEnded(lease.leaseEndDate) || ['PAUSED', 'APPROVED', 'TRANSFERRED', 'LEASED'].includes(lease.status)) throw new Error('Listing unavailable');
    const tenantName = await requireTrustedDisplayName(ctx, identity);
    return ctx.db.insert("inquiries", { listingId: args.listingId, tenantName, message: args.message.trim(), userId: identity.subject, tenantEmail: identity.email || "", status: "pending", replies: [], createdAt: Date.now() });
  },
});
export const replyToInquiry = mutation({
  args: { inquiryId: v.id("inquiries"), sender: v.string(), text: v.string() },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    await consume(ctx, identity, 'legacy-inquiry-reply', 20);
    const inquiry = await ctx.db.get(args.inquiryId);
    if (!inquiry || !await canRead(ctx, identity, inquiry)) throw new Error("Forbidden");
    if (!args.text.trim() || args.text.length > 10000) throw new Error("Invalid reply");
    const replies = [...(inquiry.replies || []), { sender: identity.subject, text: args.text, sentAt: new Date().toISOString() }];
    await ctx.db.patch(inquiry._id, { replies });
    return true;
  },
});
