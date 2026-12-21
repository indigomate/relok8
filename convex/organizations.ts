import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { requireIdentity } from './lib/auth';

export type OrganizationRole = 'owner' | 'admin' | 'manager' | 'agent' | 'viewer';

const roleRank: Record<OrganizationRole, number> = {
  viewer: 10,
  agent: 20,
  manager: 30,
  admin: 40,
  owner: 50,
};

function clean(value: string, maximum: number, label: string) {
  const result = value.trim();
  if (!result || result.length > maximum) throw new Error(`Invalid ${label}`);
  return result;
}

export async function requireOrganizationRole(
  ctx: any,
  organizationId: any,
  minimumRole: OrganizationRole = 'viewer',
) {
  const identity = await requireIdentity(ctx);
  const membership = await ctx.db
    .query('organizationMembers')
    .withIndex('by_organization_user', (query: any) => query.eq('organizationId', organizationId).eq('userId', identity.subject))
    .unique();
  if (!membership || membership.status !== 'active' || roleRank[membership.role as OrganizationRole] < roleRank[minimumRole]) {
    throw new Error('Forbidden');
  }
  const organization = await ctx.db.get(organizationId);
  if (!organization || organization.status !== 'active') throw new Error('Organization unavailable');
  return { identity, organization, membership };
}

export const create = mutation({
  args: {
    name: v.string(),
    legalName: v.optional(v.string()),
    countryCode: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    const now = Date.now();
    const name = clean(args.name, 160, 'organization name');
    const legalName = args.legalName?.trim();
    if (legalName && legalName.length > 240) throw new Error('Invalid legal name');
    const countryCode = (args.countryCode || 'PL').trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(countryCode)) throw new Error('Invalid country code');
    const organizationId = await ctx.db.insert('organizations', {
      name,
      ...(legalName ? { legalName } : {}),
      countryCode,
      status: 'active',
      createdBy: identity.subject,
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert('organizationMembers', {
      organizationId,
      userId: identity.subject,
      role: 'owner',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert('auditEvents', {
      eventId: crypto.randomUUID(),
      actorId: identity.subject,
      action: 'organization_created',
      resourceType: 'organization',
      resourceId: String(organizationId),
      source: 'organization_control_plane',
      metadata: { countryCode },
      createdAt: now,
    });
    return organizationId;
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const memberships = await ctx.db
      .query('organizationMembers')
      .withIndex('by_user', (query) => query.eq('userId', identity.subject))
      .collect();
    return Promise.all(
      memberships
        .filter((membership) => membership.status === 'active')
        .map(async (membership) => ({
          membership,
          organization: await ctx.db.get(membership.organizationId),
        })),
    );
  },
});

export const members = query({
  args: { organizationId: v.id('organizations') },
  handler: async (ctx, args) => {
    await requireOrganizationRole(ctx, args.organizationId, 'manager');
    return ctx.db
      .query('organizationMembers')
      .withIndex('by_organization', (query) => query.eq('organizationId', args.organizationId))
      .collect();
  },
});

export const addMember = mutation({
  args: {
    organizationId: v.id('organizations'),
    userId: v.string(),
    role: v.union(v.literal('admin'), v.literal('manager'), v.literal('agent'), v.literal('viewer')),
  },
  handler: async (ctx, args) => {
    const { identity } = await requireOrganizationRole(ctx, args.organizationId, 'admin');
    if (!/^user_[A-Za-z0-9]+$/.test(args.userId)) throw new Error('Use a verified Clerk user ID');
    const existing = await ctx.db
      .query('organizationMembers')
      .withIndex('by_organization_user', (query) => query.eq('organizationId', args.organizationId).eq('userId', args.userId))
      .unique();
    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, { role: args.role, status: 'active', removedAt: undefined, updatedAt: now });
    } else {
      await ctx.db.insert('organizationMembers', {
        organizationId: args.organizationId,
        userId: args.userId,
        role: args.role,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      });
    }
    await ctx.db.insert('auditEvents', {
      eventId: crypto.randomUUID(),
      actorId: identity.subject,
      action: 'organization_member_added',
      resourceType: 'organizationMember',
      resourceId: `${String(args.organizationId)}:${args.userId}`,
      source: 'organization_control_plane',
      metadata: { role: args.role },
      createdAt: now,
    });
    return { success: true };
  },
});

export const removeMember = mutation({
  args: { organizationId: v.id('organizations'), userId: v.string() },
  handler: async (ctx, args) => {
    const { identity } = await requireOrganizationRole(ctx, args.organizationId, 'admin');
    if (args.userId === identity.subject) throw new Error('Leave the organization through an owner transfer');
    const member = await ctx.db
      .query('organizationMembers')
      .withIndex('by_organization_user', (query) => query.eq('organizationId', args.organizationId).eq('userId', args.userId))
      .unique();
    if (!member || member.status === 'removed') return { success: true };
    if (member.role === 'owner') throw new Error('Transfer ownership before removing an owner');
    const now = Date.now();
    await ctx.db.patch(member._id, { status: 'removed', removedAt: now, updatedAt: now });
    await ctx.db.insert('auditEvents', {
      eventId: crypto.randomUUID(),
      actorId: identity.subject,
      action: 'organization_member_removed',
      resourceType: 'organizationMember',
      resourceId: `${String(args.organizationId)}:${args.userId}`,
      source: 'organization_control_plane',
      createdAt: now,
    });
    return { success: true };
  },
});

