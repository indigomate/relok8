import { normalizeVerifiedEmail } from "./lib/clerkIdentity";
import { requireIdentity, requireSelf } from "./lib/auth";
import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

function optionalText(value: string | undefined, maximum: number, label: string): string | undefined {
  if (value === undefined) return undefined;
  const cleaned = value.trim();
  if (cleaned.length > maximum) throw new Error(`Invalid ${label}`);
  return cleaned || undefined;
}

function optionalPhone(value: string | undefined): string | undefined {
  const cleaned = optionalText(value, 25, 'phone number');
  if (cleaned && !/^\+?[0-9 ()-]{7,25}$/.test(cleaned)) throw new Error('Invalid phone number');
  return cleaned;
}

function optionalAvatar(value: string | undefined): string | undefined {
  const cleaned = optionalText(value, 2_000, 'avatar URL');
  if (!cleaned) return undefined;
  try {
    const url = new URL(cleaned);
    if (url.protocol !== 'https:') throw new Error();
    return url.toString();
  } catch {
    throw new Error('Invalid avatar URL');
  }
}

/**
 * Get a user profile by Clerk or custom userId.
 */
export const getProfile = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    await requireSelf(ctx, args.userId);
    return await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", args.userId))
      .first();
  },
});

/** Enables the landlord funnel without granting access to any existing property. */
export const startLandlordWorkspace = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const existing = await ctx.db.query('profiles').withIndex('by_userId', q => q.eq('userId', identity.subject)).first();
    if (existing?.accountStatus === 'deleted') throw new Error('Account is unavailable');
    if (existing?.landlordOnboardedAt) return existing._id;
    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, { landlordOnboardedAt: now });
      return existing._id;
    }
    return ctx.db.insert('profiles', {
      userId: identity.subject,
      isVerified: false,
      role: 'member',
      accountStatus: 'active',
      landlordOnboardedAt: now,
      createdAt: now,
    });
  },
});

/**
// Convex is the only data backend.
 */
export const upsertProfile = mutation({
  args: {
    userId: v.string(),
    fullName: v.optional(v.string()),
    email: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
    phoneNumber: v.optional(v.string()),
    whatsappNumber: v.optional(v.string()),
    isVerified: v.optional(v.boolean()),
    role: v.optional(v.string()),
    university: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await requireSelf(ctx, args.userId);
    const verifiedEmail = normalizeVerifiedEmail(identity.email, identity.emailVerified);
    const fullName = optionalText(args.fullName, 150, 'name');
    const avatarUrl = optionalAvatar(args.avatarUrl);
    const phoneNumber = optionalPhone(args.phoneNumber);
    const whatsappNumber = optionalPhone(args.whatsappNumber);
    const university = optionalText(args.university, 200, 'institution');
    const existing = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", args.userId))
      .first();

    if (existing) {
      if (existing.accountStatus === 'deleted') throw new Error('Account is unavailable');
      await ctx.db.patch(existing._id, {
        ...(args.fullName !== undefined ? { fullName } : {}),
        ...(verifiedEmail ? { email: verifiedEmail, dualWorkspaceTestAccount: verifiedEmail === 'judymissi@gmail.com' } : {}),
        ...(args.avatarUrl !== undefined ? { avatarUrl } : {}),
        ...(args.phoneNumber !== undefined ? { phoneNumber: phoneNumber ?? '' } : {}),
        ...(args.whatsappNumber !== undefined ? { whatsappNumber } : {}),


        ...(args.university !== undefined ? { university: university ?? '' } : {}),
      });
      return existing._id;
    } else {
      return await ctx.db.insert("profiles", {
        userId: args.userId,
        fullName,
        ...(verifiedEmail ? { email: verifiedEmail, dualWorkspaceTestAccount: verifiedEmail === 'judymissi@gmail.com' } : {}),
        avatarUrl,
        phoneNumber: args.phoneNumber === undefined ? undefined : phoneNumber ?? '',
        whatsappNumber,
        isVerified: false,
        role: "member",
        accountStatus: 'active',
        identityUpdatedAt: Date.now(),
        university: args.university === undefined ? undefined : university ?? '',
        createdAt: Date.now(),
      });
    }
  },
});
