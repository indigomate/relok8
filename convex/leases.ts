import { leaseHasEnded, publicLeaseAvailability, validLeaseDates } from '../src/utils/leaseTiming';
import { tenantHome, requireEmptyHome, hasTenantWorkspace } from "./lib/tenantHome";
import { consume, removeLease } from "./domain";
import { requireIdentity, requireSelf, isLandlord, requireOwner, requireLandlord, requireAdmin, publicListing, validateListing, requireTrustedDisplayName, trustedDisplayName } from "./lib/auth";
import { rememberEmailContact } from './lib/emailContacts';
import { queueEmailDelivery } from './emails';
import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { appOrigin } from './lib/appUrl';
import { normalizeSchoolDistance } from '../src/utils/schoolDistance';
import { createLandlordInvitation, normalizeLandlordEmail } from './lib/landlordInvitations';
import { syncLegacyLeaseToPropertyV2 } from './lib/propertySync';
import { inspectOwnerWorkspace } from './lib/ownerTenancy';

async function getLeaseByStringId(ctx: any, rawId: string) {
  const id = ctx.db.normalizeId("leases", rawId);
  return id ? await ctx.db.get(id) : null;
}

function publicMarketplaceListing(lease: any, now: number) {
  const availability = publicLeaseAvailability(lease, now);
  if (!availability.visible) return null;
  return publicListing({
    ...lease,
    status: availability.status,
    isLocked: availability.isLocked,
    lockedUntil: availability.lockedUntil,
  });
}

/**
 * Fetch all lease takeover listings, with optional city & roomType filtering.
 */
export const get = query({
  args: {
    city: v.optional(v.string()),
    roomType: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    let leases = await ctx.db.query("leases").collect();

    const now = Date.now();

    if (args.city && args.city !== "All Poland" && args.city !== "Anywhere in Poland") {
      leases = leases.filter(
        (l) => l.city.toLowerCase() === args.city?.toLowerCase()
      );
    }

    if (args.roomType && args.roomType !== "All room types") {
      leases = leases.filter(
        (l) => l.roomType.toLowerCase() === args.roomType?.toLowerCase()
      );
    }

    return leases.map(l => publicMarketplaceListing(l, now)).filter((l): l is NonNullable<typeof l> => l !== null);
  },
});

/**
 * Fetch a single lease takeover listing by ID.
 */
export const getById = query({
  args: {
    id: v.string(),
  },
  handler: async (ctx, args) => {
    const id = ctx.db.normalizeId("leases", args.id);
    const lease = id ? await ctx.db.get(id) : null;
    return lease ? publicListing(lease) : null;
  },
});

/** Public detail projection. Inactive and expired listings must not remain
 * reachable through a copied URL after they leave the catalog. The legacy
 * getById query remains for authenticated workspace compatibility while the
 * marketplace uses this stricter endpoint. */
export const getPublishedById = query({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const id = ctx.db.normalizeId('leases', args.id);
    const lease = id ? await ctx.db.get(id) : null;
    return lease ? publicMarketplaceListing(lease, Date.now()) : null;
  },
});

/**
 * Durable reaper for early-lock holds. Public queries may project an expired
 * hold as available for a responsive UI, but only this mutation changes the
 * canonical record so every client and downstream workflow sees the same
 * state.
 */
export const releaseExpiredHolds = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const candidates = [
      ...(await ctx.db.query('leases').withIndex('by_status', (q) => q.eq('status', 'PENDING_HOLD')).collect()),
      ...(await ctx.db.query('leases').withIndex('by_status', (q) => q.eq('status', 'RESERVED_PENDING')).collect()),
    ];
    let released = 0;
    for (const lease of candidates) {
      if (lease.isLocked && lease.lockedUntil && lease.lockedUntil > now) continue;
      await ctx.db.patch(lease._id, {
        isLocked: false,
        lockedUntil: undefined,
        lockedByUserId: undefined,
        reservedByName: undefined,
        status: 'AVAILABLE',
      });
      await ctx.db.insert('auditEvents', {
        eventId: crypto.randomUUID(),
        action: 'listing_hold_expired',
        resourceType: 'lease',
        resourceId: String(lease._id),
        source: 'lease_hold_reaper',
        metadata: { previousStatus: lease.status, expiredAt: lease.lockedUntil },
        createdAt: now,
      });
      released += 1;
    }
    return { released };
  },
});

/**
 * Create a new lease takeover listing.
 */
export const myHome = query({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const profile = await ctx.db.query('profiles').withIndex('by_userId', q => q.eq('userId', identity.subject)).first();
    if (profile?.accountStatus === 'deleted') return null;
    const home = await tenantHome(ctx, identity.subject);
    if (!home) return null;
    const { lease, owner } = home;
    const workspaceCanPrepare = owner && (await inspectOwnerWorkspace(ctx, lease)).kind !== 'blocked';
    return {
      id: lease._id, title: lease.title, city: lease.city, district: lease.district,
      photo: lease.images?.[0], rentPLN: lease.monthlyRent, occupancyStatus: lease.occupancyStatus,
      depositPLN: lease.deposit, areaM2: lease.areaM2,
      canChat: !!lease.landlordUserId && lease.landlordUserId !== identity.subject,
      moveInDate: lease.moveInDate, leaseEndDate: lease.leaseEndDate, status: lease.status,
      owner, landlordConnected: !!lease.landlordUserId,
      workspaceAvailable: !!lease.landlordUserId && !leaseHasEnded(lease.leaseEndDate) &&
        (!owner || lease.occupancyStatus !== 'vacant') && await hasTenantWorkspace(ctx, lease._id, identity.subject),
      workspaceCanPrepare,
      permission: lease.placeState?.advertisingPermission === true,
      landlordEmail: owner ? lease.landlordContactEmail : undefined,
      landlordPhone: owner ? lease.landlordContactPhone : undefined,
    };
  },
});

export const prepareMyWorkspace = mutation({
  args: { confirmOccupied: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    // Resolve the home from the caller, never a caller-supplied property/user ID.
    const home = await tenantHome(ctx, identity.subject);
    if (!home?.owner) throw new Error('Only the current listing tenant can update occupancy.');
    const { lease } = home;
    const state = await inspectOwnerWorkspace(ctx, lease);
    if (state.kind === 'blocked') throw new Error('Your tenancy access needs review. Contact support.');
    if (lease.occupancyStatus === 'vacant' && args.confirmOccupied !== true) {
      throw new Error('Confirm that you still live here before opening your workspace.');
    }
    const correctingOccupancy = args.confirmOccupied === true && lease.occupancyStatus !== 'occupied';
    if (correctingOccupancy) await ctx.db.patch(lease._id, { occupancyStatus: 'occupied' });
    if (state.kind !== 'ready' || correctingOccupancy) {
      await syncLegacyLeaseToPropertyV2(ctx, lease._id, {
        actorId: identity.subject, action: 'home_workspace_prepared', source: 'my_place',
      });
    }
    if (!(await hasTenantWorkspace(ctx, lease._id, identity.subject))) {
      throw new Error('Your tenancy access needs review. Contact support.');
    }
    return { id: lease._id };
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    address: v.string(),
    city: v.string(),
    district: v.optional(v.string()),
    monthlyRent: v.number(),
    deposit: v.number(),
    roomType: v.string(),
    areaM2: v.number(),
    floor: v.optional(v.number()),
    occupancyStatus: v.optional(v.union(v.literal("occupied"), v.literal("vacant"))),
    moveInDate: v.string(),
    leaseEndDate: v.string(),
    coordinates: v.optional(
      v.object({
        lat: v.number(),
        lng: v.number(),
      })
    ),
    currentTenant: v.optional(
      v.object({
        name: v.string(),
        status: v.string(),
        avatar: v.string(),
      })
    ),
    amenities: v.array(v.string()),
    description: v.optional(v.string()),
    images: v.optional(v.array(v.string())),
    czynszAdmin: v.optional(v.number()),
    billsIncluded: v.optional(v.boolean()),
    billsMode: v.optional(v.union(v.literal("included"), v.literal("fixed"), v.literal("usage"))),
    fixedBillsPLN: v.optional(v.number()),
    isFurnished: v.optional(v.boolean()),
    flatmatesCount: v.optional(v.number()),
    distanceToCampus: v.optional(v.string()),
    meldunekAllowed: v.optional(v.boolean()),
    landlordName: v.optional(v.string()),
    landlordContactEmail: v.optional(v.string()),
    landlordEmailPending: v.optional(v.boolean()),
    landlordContactPhone: v.optional(v.string()),
    universitiesNearby: v.optional(v.array(v.string())),
    transitNearby: v.optional(v.string()),
    locale: v.optional(v.union(v.literal("en"), v.literal("pl"))),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    await consume(ctx, identity, "listing-create", 5);
    validateListing(args);
    if (leaseHasEnded(args.leaseEndDate)) throw new Error("Current lease has ended. Update the dates before publishing.");
    if (!args.landlordContactPhone || !/^\+[1-9]\d{7,14}$/.test(args.landlordContactPhone)) throw new Error("Invalid landlord phone number");
    const landlordContactEmail = args.landlordContactEmail?.trim()
      ? normalizeLandlordEmail(args.landlordContactEmail)
      : undefined;
    if (!landlordContactEmail && args.landlordEmailPending !== true) {
      throw new Error("Add the landlord email or confirm that you do not have it yet");
    }
    if (args.billsMode === "fixed" ? !Number.isFinite(args.fixedBillsPLN) || !(args.fixedBillsPLN! > 0) : args.fixedBillsPLN !== undefined) throw new Error("Invalid fixed monthly bills");
    const normalizedDistanceToCampus = normalizeSchoolDistance(args.distanceToCampus);
    if (args.distanceToCampus?.trim() && !normalizedDistanceToCampus) throw new Error("Enter the travel time to school in minutes");
    for (const url of args.images || []) {
      const upload = await ctx.db.query('uploads').withIndex('by_url', q => q.eq('url', url)).unique();
      if (!upload || upload.ownerId !== identity.subject) throw new Error('Use your own uploaded photos');
    }
    await requireEmptyHome(ctx, identity.subject);
    const profile = await ctx.db.query('profiles').withIndex('by_userId', q => q.eq('userId', identity.subject)).unique();
    const tenantName = trustedDisplayName(profile?.fullName) || trustedDisplayName(identity.name) || 'Listing author';
    const contact = await rememberEmailContact(ctx, identity, args.locale);
    const { locale: _locale, distanceToCampus: _distanceToCampus, ...listingArgs } = args;
    const listingEmailKey = crypto.randomUUID();
    const leaseId = await ctx.db.insert("leases", {
      ...listingArgs,
      currentTenant: { name: tenantName, status: 'Departing Tenant', avatar: profile?.avatarUrl || identity.pictureUrl || '' },
      ...(landlordContactEmail ? { landlordContactEmail } : {}),
      landlordEmailPending: !landlordContactEmail,
      ...(normalizedDistanceToCampus ? { distanceToCampus: normalizedDistanceToCampus } : {}),
      ownerId: identity.subject,
      isLocked: false,
      status: "AVAILABLE",
      createdAt: Date.now(),
    });
    const lease = await ctx.db.get(leaseId);
    if (!lease) throw new Error('Listing could not be created');
    if (landlordContactEmail) {
      await createLandlordInvitation(ctx, {
        lease,
        ownerId: identity.subject,
        ownerName: identity.name,
        email: landlordContactEmail,
        locale: args.locale,
      });
    } else if (contact) {
      await queueEmailDelivery(ctx, {
        idempotencyKey: `landlord-email-missing:${String(leaseId).replace(/[^A-Za-z0-9_.-]/g, '_')}:0d`,
        userId: identity.subject,
        recipient: contact.email,
        template: 'landlord_email_reminder',
        locale: contact.locale,
        templateData: {
          recipientName: contact.name,
          listingTitle: args.title,
          city: args.city,
          ctaUrl: `${appOrigin()}${contact.locale === 'pl' ? '/pl' : ''}/place?listing=${leaseId}`,
        },
        relatedId: String(leaseId),
        scheduleDelivery: !contact.email.endsWith('.test'),
      });
    }
    if (contact) {
      const expiryDate = new Intl.DateTimeFormat(contact.locale === 'pl' ? 'pl-PL' : 'en-GB', {
        dateStyle: 'long',
        timeZone: 'Europe/Warsaw',
      }).format(new Date(`${args.leaseEndDate}T12:00:00Z`));
      await queueEmailDelivery(ctx, {
        idempotencyKey: `listing-published:${listingEmailKey}`,
        userId: identity.subject,
        recipient: contact.email,
        template: 'listing_published',
        locale: contact.locale,
        templateData: {
          recipientName: contact.name,
          listingTitle: args.title,
          city: args.city,
          expiryDate,
          ctaUrl: `${appOrigin()}${contact.locale === 'pl' ? '/pl' : ''}/listing/${leaseId}`,
        },
        relatedId: String(leaseId),
        scheduleDelivery: !contact.email.endsWith('.test'),
      });
    }
    await syncLegacyLeaseToPropertyV2(ctx, leaseId, {
      actorId: identity.subject,
      action: 'property_created',
      source: 'leases_create',
    });
    return leaseId;
  },
});

/**
 * Place an atomic 15-minute EarlyLock hold on a lease.
 */
export const reserve = mutation({
  args: {
    leaseId: v.string(),
    userId: v.string(),
    userName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await requireSelf(ctx, args.userId);
    await consume(ctx, identity, "reserve", 10);
    const lease = await getLeaseByStringId(ctx, args.leaseId);

    if (!lease) {
      throw new Error(`Lease ${args.leaseId} not found`);
    }

    if (!validLeaseDates(lease.moveInDate, lease.leaseEndDate) || leaseHasEnded(lease.leaseEndDate)) throw new Error("Current lease has ended or its dates need updating");
    if (!["AVAILABLE", "PENDING_HOLD", "RESERVED_PENDING"].includes(lease.status || "")) throw new Error("Listing unavailable");
    if (lease.ownerId === identity.subject || isLandlord(lease, identity)) throw new Error("You cannot reserve your own listing");
    const reservedByName = await requireTrustedDisplayName(ctx, identity);
    const now = Date.now();
    if (lease.isLocked && lease.lockedUntil && lease.lockedUntil > now) {
      if (lease.lockedByUserId !== args.userId) {
        throw new Error("This room is currently being held by another student");
      }
    }

    const lockedUntil = lease.lockedByUserId === identity.subject && lease.lockedUntil && lease.lockedUntil! > now ? lease.lockedUntil! : now + 15 * 60 * 1000;
    await ctx.db.patch(lease._id, {
      isLocked: true,
      lockedUntil,
      lockedByUserId: args.userId,
      reservedByName,
      status: "PENDING_HOLD",
    });

    return {
      success: true,
      lockedUntil,
      leaseId: lease._id,
    };
  },
});

/**
 * Release an active hold on a lease.
 */
export const release = mutation({
  args: {
    leaseId: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    await consume(ctx, identity, "takeover", 10);
    const lease = await getLeaseByStringId(ctx, args.leaseId);

    if (!lease) return false;

    if (lease.lockedByUserId !== identity.subject || !["AVAILABLE", "PENDING_HOLD", "RESERVED_PENDING"].includes(lease.status || "AVAILABLE")) throw new Error("Forbidden");
    await ctx.db.patch(lease._id, {
      isLocked: false,
      lockedUntil: undefined,
      lockedByUserId: undefined,
      reservedByName: undefined,
      status: "AVAILABLE",
    });

    return true;
  },
});

/**
 * Delete a lease takeover listing by ID.
 */
export const deleteLease = mutation({
  args: {
    id: v.string(),
  },
  handler: async (ctx, args) => {
    const lease = await getLeaseByStringId(ctx, args.id);

    if (lease) {
      await requireOwner(ctx, lease);
      await removeLease(ctx, lease);
      return { success: true };
    }
    return { success: false, message: "Not found" };
  },
});

/**
 * Fetch listings associated with a specific landlord's email address.
 */
export const getByLandlordEmail = query({
  args: {
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    if (identity.emailVerified !== true || !identity.email || identity.email.toLowerCase() !== args.email.trim().toLowerCase()) return [];
    if (!args.email) return [];
    const leases = await ctx.db
      .query("leases")
      .withIndex("by_landlord_user", (q) => q.eq("landlordUserId", identity.subject))
      .collect();
    return leases.filter((l) => isLandlord(l, identity));
  },
});

/**
 * Landlord approves a pending takeover for a lease.
 */
export const approveTakeover = mutation({
  args: {
    leaseId: v.string(),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const lease = await getLeaseByStringId(ctx, args.leaseId);

    if (!lease) {
      throw new Error(`Lease ${args.leaseId} not found`);
    }

    await requireLandlord(ctx, lease);
    if (!validLeaseDates(lease.moveInDate, lease.leaseEndDate) || leaseHasEnded(lease.leaseEndDate)) throw new Error("Update the lease dates before approving a takeover");
    if (lease.status !== "PENDING_HOLD" && lease.status !== "RESERVED_PENDING") throw new Error("No pending takeover");
    if (!lease.lockedUntil || lease.lockedUntil <= Date.now()) throw new Error("Takeover request expired");
    await ctx.db.patch(lease._id, {
      status: "APPROVED",
      isLocked: true,
      lockedUntil: undefined,
    });

    // Also update any matching reservation for this lease
    const reservation = await ctx.db
      .query("reservations")
      .withIndex("by_listingId", (q) => q.eq("listingId", args.leaseId))
      .first();

    if (reservation) {
      await ctx.db.patch(reservation._id, {
        status: "LANDLORD_APPROVED",
      });
    }

    // Also update pending inquiries for this listing to handover_agreed
    const inquiries = await ctx.db
      .query("inquiries")
      .withIndex("by_listingId", (q) => q.eq("listingId", args.leaseId))
      .collect();

    for (const inq of inquiries) {
      if (inq.status === "pending" && inq.userId === lease.lockedByUserId) {
        await ctx.db.patch(inq._id, {
          status: "handover_agreed",
        });
      }
    }

    await syncLegacyLeaseToPropertyV2(ctx, lease._id, {
      actorId: lease.landlordUserId,
      action: 'takeover_approved',
      source: 'leases_approve_takeover',
    });

    return {
      success: true,
      status: "APPROVED",
      leaseId: lease._id,
      message: "Takeover approved. No funds have been moved; arrange the agreement and deposit directly.",
    };
  },
});

/**
 * Landlord rejects a pending takeover, releasing the room back to available.
 */
export const rejectTakeover = mutation({
  args: {
    leaseId: v.string(),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const lease = await getLeaseByStringId(ctx, args.leaseId);

    if (!lease) {
      throw new Error(`Lease ${args.leaseId} not found`);
    }

    await requireLandlord(ctx, lease);
    if (lease.status !== "PENDING_HOLD" && lease.status !== "RESERVED_PENDING") throw new Error("No pending takeover");
    if (!lease.lockedUntil || lease.lockedUntil <= Date.now()) throw new Error("Takeover request expired");
    await ctx.db.patch(lease._id, {
      status: "AVAILABLE",
      isLocked: false,
      lockedUntil: undefined,
      lockedByUserId: undefined,
      reservedByName: undefined,
    });

    // Update reservation if exists
    const reservation = await ctx.db
      .query("reservations")
      .withIndex("by_listingId", (q) => q.eq("listingId", args.leaseId))
      .first();

    if (reservation) {
      await ctx.db.patch(reservation._id, {
        status: "CANCELLED",
      });
    }

    await syncLegacyLeaseToPropertyV2(ctx, lease._id, {
      actorId: lease.landlordUserId,
      action: 'takeover_rejected',
      source: 'leases_reject_takeover',
    });

    return {
      success: true,
      status: "AVAILABLE",
      leaseId: lease._id,
      message: "Takeover declined. Room unlocked and returned to active search catalog.",
    };
  },
});

/**
 * Request or simulate a takeover on a lease for testing the landlord approval workflow.
 */
export const requestTakeover = mutation({
  args: {
    leaseId: v.string(),
    studentName: v.string(),
    studentEmail: v.optional(v.string()),
    studentPhone: v.optional(v.string()),
    message: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    await consume(ctx, identity, "takeover", 10);
    const message = args.message?.trim();
    if ((message && message.length > 10_000) || (args.studentPhone && (!/^\+?[0-9 ()-]{7,25}$/.test(args.studentPhone) || args.studentPhone.length > 25))) throw new Error('Invalid takeover request');
    const lease = await getLeaseByStringId(ctx, args.leaseId);

    if (!lease) throw new Error("Lease not found");

    const now = Date.now();
    if (lease.ownerId === identity.subject || isLandlord(lease, identity) || !validLeaseDates(lease.moveInDate, lease.leaseEndDate) || leaseHasEnded(lease.leaseEndDate) || ["PAUSED", "APPROVED", "TRANSFERRED", "LEASED"].includes(lease.status) || (lease.isLocked && lease.lockedUntil && lease.lockedUntil > now && lease.lockedByUserId !== identity.subject)) throw new Error("Listing unavailable");
    const studentName = await requireTrustedDisplayName(ctx, identity);
    await ctx.db.patch(lease._id, {
      status: "PENDING_HOLD",
      isLocked: true,
      lockedUntil: lease.lockedByUserId === identity.subject && lease.lockedUntil && lease.lockedUntil > now ? lease.lockedUntil : now + 15 * 60 * 1000,
      reservedByName: studentName,
      lockedByUserId: identity.subject,
    });

    // Record an inquiry for the landlord to review
    await ctx.db.insert("inquiries", {
      listingId: args.leaseId,
      tenantName: studentName,
      tenantEmail: identity.email || "",
      userId: identity.subject,
      message: message || "I would like to discuss taking over this lease and the required landlord approval.",
      status: "pending",
      createdAt: now,
    });

    return { success: true, leaseId: lease._id, status: "PENDING_HOLD" };
  },
});

/**
 * Assign an existing listing to a landlord email.
 */
export const claimListingAsLandlord = mutation({
  args: {
    leaseId: v.string(),
    landlordEmail: v.string(),
    landlordName: v.optional(v.string()),
  },
  handler: async () => { throw new Error("Demo data and self-service landlord claims are disabled; use a verified invitation.");
  },
});

/**
 * Seed a demo lease takeover listing directly for the landlord's email so testing is instant.
 */
export const seedLandlordDemoListing = mutation({
  args: {
    landlordEmail: v.string(),
    landlordName: v.optional(v.string()),
    withPendingTakeover: v.optional(v.boolean()),
  },
  handler: async () => { throw new Error("Demo data and self-service landlord claims are disabled; use a verified invitation.");
  },
});

/**
 * Clear all leases completely for a clean zero-listing state.
 */
export const clearAllLeases = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const all = await ctx.db.query("leases").collect();
    for (const lease of all) {
      await removeLease(ctx, lease);
    }
    return { deleted: all.length };
  },
});



export const mine = query({ args: {}, handler: async (ctx) => {
  const identity = await requireIdentity(ctx);
  const owned = await ctx.db
    .query('leases')
    .withIndex('by_owner', (q) => q.eq('ownerId', identity.subject))
    .collect();
  return owned.map(publicListing);
} });

export const assignOwner = mutation({ args: { leaseId: v.id('leases'), ownerId: v.string() }, handler: async (ctx, args) => {
  await requireAdmin(ctx);
  if (!/^user_[a-zA-Z0-9]+$/.test(args.ownerId)) throw new Error('Use a verified Clerk user ID');
  const lease = await ctx.db.get(args.leaseId);
  if (!lease || lease.ownerId) throw new Error('Only ownerless legacy listings can be assigned');
  if (lease.status !== 'TRANSFERRED') await requireEmptyHome(ctx, args.ownerId);
  await ctx.db.patch(lease._id, { ownerId: args.ownerId });
  await syncLegacyLeaseToPropertyV2(ctx, lease._id, {
    actorId: args.ownerId,
    action: 'legacy_owner_assigned',
    source: 'leases_assign_owner',
  });
} });
