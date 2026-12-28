import { visibleWorkspaceNotification } from './lib/workspacePrivacy';
import { conversationPath } from './lib/conversations';
import { homeTenantId, tenantHome } from './lib/tenantHome';
import { publicListingAddress } from '../src/utils/listingAgent';
import { validLeaseDates, leaseHasEnded } from '../src/utils/leaseTiming';
import { query, mutation, internalMutation, action } from "./_generated/server";
import { internal } from './_generated/api';
import { v, ConvexError } from "convex/values";
import { requireIdentity, isLandlord, validateMoney } from "./lib/auth";
import { findInvitation } from './lib/invitations';
import { lookupClerkContact } from './lib/clerkIdentity';
import { DEFAULT_REWARD_CONFIG, DEFAULT_INSURANCE_CONFIG } from "../src/types/relok8";
import { rememberEmailContact } from './lib/emailContacts';
import { createLandlordInvitation } from './lib/landlordInvitations';
import { normalizeSchoolDistance } from '../src/utils/schoolDistance';
import { archivePropertyForDeletedLease, syncLegacyLeaseToPropertyV2 } from './lib/propertySync';

const text = (value: unknown, max = 10000): string => {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new Error('Invalid text');
  return value.trim();
};
const landlord = isLandlord;
const PLACEHOLDER_NAMES = new Set(['name unavailable', 'relok8 member', 'user', 'add your name']);
function usableName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.trim().replace(/\s+/g, ' ');
  if (!name || name.length > 150 || PLACEHOLDER_NAMES.has(name.toLowerCase())) return null;
  return name;
}
const owns = (lease: any, identity: any): boolean => lease.ownerId === identity.subject;
async function leaseFor(ctx: any, placeId: string) {
  const id = ctx.db.normalizeId('leases', placeId);
  const lease = id ? await ctx.db.get(id) : null;
  if (!lease) throw new Error('Place not found');
  return lease;
}
function allow(lease: any, identity: any, role?: string) {
  if (!(role === 'tenant' ? owns(lease, identity) : role === 'landlord' ? landlord(lease, identity) : owns(lease, identity) || landlord(lease, identity))) throw new Error('Forbidden');
}
async function record(ctx: any, kind: string, key: string) {
  return ctx.db.query('domainRecords').withIndex('by_key', (q: any) => q.eq('kind', kind).eq('key', key)).unique();
}
async function put(ctx: any, kind: string, key: string, ownerId: string, data: any, placeId?: string) {
  const existing = await record(ctx, kind, key);
  if (existing) await ctx.db.patch(existing._id, { data, ...(kind === 'room-thread' ? { ownerId } : {}) });
  else await ctx.db.insert('domainRecords', { kind, key, ownerId, data, ...(placeId ? { placeId } : {}) });
  return data;
}
function hiddenFor(data: any, userId: string): boolean {
  return typeof data?.hiddenFor?.[userId] === 'number';
}
function withVisibility(data: any, userId: string, hidden: boolean, now: number) {
  const next = { ...(data?.hiddenFor || {}) };
  if (hidden) next[userId] = now;
  else delete next[userId];
  return { ...data, hiddenFor: next };
}
function withoutVisibility(data: any) {
  const { hiddenFor: _hiddenFor, ...visible } = data || {};
  return visible;
}
function toPlace(lease: any, identity: any) {
  const state = lease.placeState || {};
  const participant = owns(lease, identity) || landlord(lease, identity);
  return { ...(participant ? state : {}), id: lease._id, publicationStatus: lease.status, occupancyStatus: lease.occupancyStatus, leaseEndDate: lease.leaseEndDate, tenantId: participant ? lease.ownerId || '' : '', landlordId: participant ? lease.landlordUserId || '' : '', tenantName: lease.currentTenant?.name || '', landlordName: lease.landlordName || '', title: lease.title, city: lease.city, district: lease.district || '', address: participant ? lease.address : publicListingAddress(lease.address), rentPLN: lease.monthlyRent, czynszPLN: lease.czynszAdmin || 0, depositPLN: lease.deposit, availableFrom: lease.moveInDate, roomType: lease.roomType, flatmates: lease.flatmatesCount || 0, furnished: !!lease.isFurnished, billsIncluded: !!lease.billsIncluded, billsMode: lease.billsMode, fixedBillsPLN: lease.fixedBillsPLN, meldunekOk: !!lease.meldunekAllowed, commuteNote: normalizeSchoolDistance(lease.distanceToCampus), nearInstitutions: lease.universitiesNearby || [], photos: lease.images || [], rules: lease.description || '', status: state.status || 'available_for_takeover' };
}

// Resolve the tenant for the private home only. Enquiries always belong to
// the original listing author, even when the applicant becomes the new tenant.
async function homeRoom(ctx: any, lease: any) {
  if (lease.status !== 'TRANSFERRED') return lease;
  const ownerId = await homeTenantId(ctx, lease);
  const profile = ownerId ? await ctx.db.query('profiles')
    .withIndex('by_userId', (q: any) => q.eq('userId', ownerId)).unique() : null;
  return { ...lease, ownerId, currentTenant: { name: profile?.fullName || '' }, placeState: {status: 'handed_over'} };
}

async function messagesWithAuthorNames(ctx: any, messages: any[], lease: any, prospectName?: string) {
  const authorIds = [...new Set(messages.map((message) => message.authorId).filter(Boolean))];
  const profiles = await Promise.all(authorIds.map((authorId) => (
    ctx.db.query('profiles').withIndex('by_userId', (query: any) => query.eq('userId', authorId)).unique()
  )));
  const names = new Map(profiles.filter(Boolean).map((profile: any) => [profile.userId, profile.fullName?.trim()]));
  return messages.map((storedMessage) => {
    const message = withoutVisibility(storedMessage);
    const profileName = names.get(message.authorId);
    const roleName = message.authorType === 'tenant'
      ? lease.currentTenant?.name
      : message.authorType === 'landlord'
        ? lease.landlordName
        : message.authorType === 'prospect'
          ? prospectName
          : undefined;
    const authorName = profileName || roleName?.trim();
    return authorName ? { ...message, authorName } : message;
  });
}
async function notify(ctx: any, recipient: string | undefined, placeId: string, body: string, conversation?: string, type = 'system') {
  if (!recipient) return;
  const id = `${Date.now()}-${placeId}-${recipient}-${Math.random().toString(36).slice(2)}`;
  await put(ctx, 'notification', id, recipient, { id, userId: recipient, type, placeId, body, ...(conversation ? { conversation } : {}), createdAt: Date.now() }, placeId);
}
// Bind every direct conversation to the actual tenant and landlord account pair.
function roomScopeMatches(data: any, lease: any): boolean {
  return !!lease.ownerId && !!lease.landlordUserId &&
    data?.roomTenantId === lease.ownerId && data?.roomLandlordId === lease.landlordUserId;
}
function requireConnectedRoom(lease: any, identity: any) {
  allow(lease, identity);
  if (!lease.ownerId || !lease.landlordUserId || lease.ownerId === lease.landlordUserId) {
    throw new Error('Connect the landlord before starting a private conversation');
  }
}
async function authorizedThread(ctx: any, id: string, identity: any) {
  const row = await record(ctx, 'thread', id);
  if (!row) throw new Error('Thread not found');
  const lease = await leaseFor(ctx, row.placeId);
  if (row.ownerId !== identity.subject && !owns(lease, identity)) throw new Error('Forbidden');
  return { row, lease };
}
export async function consume(ctx: any, identity: any, operation: string, limit = 30) {
  const now = Date.now();
  const bucket = await ctx.db.query('rateLimits').withIndex('by_user_operation', (q: any) => q.eq('userId', identity.subject).eq('operation', operation)).unique();
  if (bucket && now - bucket.start < 60000 && bucket.count >= limit) throw new Error('Too many requests; please try again later');
  if (bucket) await ctx.db.patch(bucket._id, now - bucket.start >= 60000 ? { start: now, count: 1 } : { count: bucket.count + 1 });
  else await ctx.db.insert('rateLimits', { userId: identity.subject, operation, start: now, count: 1 });
}
export const quota = internalMutation({ args: { operation: v.string(), limit: v.number() }, handler: async (ctx, args) => { const identity = await requireIdentity(ctx); await consume(ctx, identity, args.operation, args.limit); } });

export const guestQuota = internalMutation({
  args: { visitorId: v.string(), operation: v.string(), limit: v.number() },
  handler: async (ctx, args) => {
    const visitorId = text(args.visitorId, 120);
    await consume(ctx, { subject: `guest:${visitorId}` }, args.operation, args.limit);
  },
});

export const recordOnloReply = internalMutation({
  args: { threadId: v.string(), requestedBy: v.string(), body: v.string() },
  handler: async (ctx, args) => {
    const row = await record(ctx, 'thread', text(args.threadId, 200));
    if (!row) throw new Error('Thread not found');
    const lease = await leaseFor(ctx, row.placeId);
    const participants = [row.ownerId, lease.ownerId].filter(Boolean);
    if (!participants.includes(args.requestedBy)) throw new Error('Forbidden');
    const now = Date.now();
    const message = {
      id: `${now}-${row.key}-onlo-${Math.random().toString(36).slice(2)}`,
      threadId: row.key,
      authorId: 'onlo',
      authorType: 'onlo',
      authorName: 'Onlo',
      onBehalfOf: args.requestedBy,
      body: text(args.body),
      createdAt: now,
    };
    await put(ctx, 'message', message.id, args.requestedBy, message, lease._id);
    const unreadFor = [...new Set(participants.filter((id) => id !== args.requestedBy))];
    const nextHiddenFor = { ...(row.data.hiddenFor || {}) };
    for (const participant of [...unreadFor, args.requestedBy]) delete nextHiddenFor[participant];
    const thread = { ...row.data, handledBy: 'onlo', lastMessageAt: now, unreadFor, hiddenFor: nextHiddenFor };
    await put(ctx, 'thread', row.key, row.ownerId, thread, lease._id);
    for (const recipient of unreadFor) {
      const notification = { id: `${message.id}:${recipient}`, userId: recipient, type: 'message', placeId: lease._id, conversation: '/messages?thread=' + encodeURIComponent(row.key), body: 'Onlo added a reply to your conversation', createdAt: now };
      await put(ctx, 'notification', notification.id, recipient, notification, lease._id);
    }
    await ctx.scheduler.runAfter(2 * 60_000, (internal as any).emailAutomation.queueThreadMessageNotifications, { threadId: row.key });
    await ctx.scheduler.runAfter(2 * 60_000, (internal as any).whatsapp.queueThreadMessageNotifications, { threadId: row.key });
    return { reply: message, thread };
  },
});

export const read = query({
  args: { operation: v.string(), input: v.any() },
  handler: async (ctx, { operation, input }) => {
    const identity = await requireIdentity(ctx);
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid input');
    switch (operation) {
      case 'currentUser': {
        const settings = (await record(ctx, 'settings', identity.subject))?.data || {};
        const profile = await ctx.db.query('profiles').withIndex('by_userId', (q: any) => q.eq('userId', identity.subject)).unique();
        const landlordLease = await ctx.db
          .query('leases')
          .withIndex('by_landlord_user', (q: any) => q.eq('landlordUserId', identity.subject))
          .first();
        const ownedLease = landlordLease ? null : await tenantHome(ctx, identity.subject);
        const role = landlordLease ? 'landlord' : ownedLease ? 'tenant' : 'prospect';
        return { id: identity.subject, name: usableName(profile?.fullName) || usableName(identity.name) || 'Add your name', email: identity.email || '', avatar: identity.pictureUrl || '', role, isVerified: profile?.isVerified === true, isAvailable: true, ...settings };
      }
      case 'places': {
        const [ownedLeases, landlordLeases, prospectThreadRows] = await Promise.all([
          ctx.db.query('leases').withIndex('by_owner', (q: any) => q.eq('ownerId', identity.subject)).collect(),
          ctx.db.query('leases').withIndex('by_landlord_user', (q: any) => q.eq('landlordUserId', identity.subject)).collect(),
          input.includeProspects
            ? ctx.db.query('domainRecords').withIndex('by_owner', (q: any) => q.eq('kind', 'thread').eq('ownerId', identity.subject)).collect()
            : Promise.resolve([]),
        ]);
        const leaseById = new Map<string, any>();
        for (const l of [...ownedLeases, ...landlordLeases]) {
          leaseById.set(String(l._id), l);
        }
        for (const threadRow of prospectThreadRows) {
          if (!threadRow.placeId || leaseById.has(threadRow.placeId)) continue;
          const normalizedId = ctx.db.normalizeId('leases', threadRow.placeId);
          const prospectLease = normalizedId ? await ctx.db.get(normalizedId) : null;
          if (prospectLease) leaseById.set(String(prospectLease._id), prospectLease);
        }
        const home = await tenantHome(ctx, identity.subject);
        if (home && !home.owner) leaseById.set(String(home.lease._id), home.lease);
        const places = await Promise.all([...leaseById.values()].map(async l => {
          if (l.status !== 'TRANSFERRED') return toPlace(l, identity);
          const room = await homeRoom(ctx, l);
          const place = toPlace(room, identity);
          // Keep the original name on the two-person enquiry and never expose
          // an incoming tenant's identity to other applicants.
          return { ...place, tenantName: l.currentTenant?.name || '',
            roomTenantName: place.tenantId ? room.currentTenant.name : undefined };
        }));
        return places
          .filter((p) => (!input.city || p.city === input.city) && (!input.status || p.status === input.status));
      }
      case 'place': {
        const lease = await homeRoom(ctx, await leaseFor(ctx, text(input.id, 100)));
        allow(lease, identity);
        return toPlace(lease, identity);
      }
      case 'threads': {
        const [prospectThreads, ownedLeases] = await Promise.all([
          ctx.db.query('domainRecords').withIndex('by_owner', (q: any) => q.eq('kind', 'thread').eq('ownerId', identity.subject)).collect(),
          ctx.db.query('leases').withIndex('by_owner', (q: any) => q.eq('ownerId', identity.subject)).collect(),
        ]);
        const ownedLeaseMap = new Map<string, any>(ownedLeases.map((lease) => [String(lease._id), lease]));
        const ownerThreadsNested = await Promise.all(
          ownedLeases.map((lease) =>
            ctx.db.query('domainRecords').withIndex('by_place', (q: any) => q.eq('kind', 'thread').eq('placeId', lease._id)).collect(),
          ),
        );
        const rowsByKey = new Map<string, any>();
        for (const row of [...prospectThreads, ...ownerThreadsNested.flat()]) {
          rowsByKey.set(row.key, row);
        }
        const visibleRows: Array<{ row: any; lease: any }> = [];
        for (const row of rowsByKey.values()) {
          if (input.placeId && row.placeId !== input.placeId) continue;
          const lease = row.placeId ? ownedLeaseMap.get(String(row.placeId)) || (await leaseFor(ctx, row.placeId)) : null;
          if (!lease) continue;
          if ((row.ownerId === identity.subject || owns(lease, identity)) && !hiddenFor(row.data, identity.subject)) {
            visibleRows.push({ row, lease });
          }
        }
        const prospectIds = [...new Set(visibleRows.map(({ row }) => row.data?.prospectId).filter(Boolean))];
        const profiles = await Promise.all(
          prospectIds.map((prospectId) =>
            ctx.db.query('profiles').withIndex('by_userId', (q: any) => q.eq('userId', prospectId)).unique(),
          ),
        );
        const names = new Map(profiles.filter(Boolean).map((profile: any) => [profile.userId, profile.fullName]));
        return visibleRows
          .map(({ row }) => ({
            ...withoutVisibility(row.data),
            prospectName: names.get(row.data.prospectId) || row.data.prospectName,
          }))
          .sort((a, b) => b.lastMessageAt - a.lastMessageAt);
      }
      case 'thread': {
        const { row } = await authorizedThread(ctx, text(input.id, 100), identity);
        const profile = row.data.prospectId
          ? await ctx.db.query('profiles').withIndex('by_userId', (q: any) => q.eq('userId', row.data.prospectId)).unique()
          : null;
        return { ...withoutVisibility(row.data), prospectName: profile?.fullName || row.data.prospectName };
      }
      case 'messages': {
        const { row, lease } = await authorizedThread(ctx, text(input.threadId, 100), identity);
        const profile = row.data.prospectId
          ? await ctx.db.query('profiles').withIndex('by_userId', (q: any) => q.eq('userId', row.data.prospectId)).unique()
          : null;
        const messages = (
          await ctx.db
            .query('domainRecords')
            .withIndex('by_place', (q: any) => q.eq('kind', 'message').eq('placeId', lease._id))
            .collect()
        )
          .filter((r) => r.data.threadId === row.key && !hiddenFor(r.data, identity.subject))
          .map((r) => r.data)
          .sort((a, b) => a.createdAt - b.createdAt);
        return messagesWithAuthorNames(ctx, messages, lease, profile?.fullName || row.data.prospectName);
      }
      case 'roomMessages': {
        const lease = await homeRoom(ctx, await leaseFor(ctx, text(input.placeId, 100))); allow(lease, identity);
        if (!lease.ownerId || !lease.landlordUserId) return [];
        if (input.expectedTenantId !== undefined && input.expectedTenantId !== lease.ownerId) return [];
        const messages = (await ctx.db.query('domainRecords').withIndex('by_place', q => q.eq('kind', 'message').eq('placeId', lease._id)).collect())
          .filter(r => r.data.threadId === `place-room-${lease._id}` && roomScopeMatches(r.data, lease) && !hiddenFor(r.data, identity.subject))
          .map(r => withoutVisibility(r.data)).sort((a, b) => a.createdAt - b.createdAt);
        return messagesWithAuthorNames(ctx, messages, lease);
      }
      case 'notifications': {
        const mine = await ctx.db.query('domainRecords').withIndex('by_owner', q => q.eq('kind', 'notification').eq('ownerId', identity.subject)).collect();
        const emailed = identity.emailVerified === true && identity.email ? await ctx.db.query('domainRecords').withIndex('by_owner', q => q.eq('kind', 'notification').eq('ownerId', `email:${identity.email!.toLowerCase()}`)).collect() : [];
        const candidates = [...mine, ...emailed].filter(r => !hiddenFor(r.data, identity.subject));
        const allowed = await Promise.all(candidates.map(r => visibleWorkspaceNotification(ctx, r.data, identity.subject)));
        const roleMatches = await Promise.all(candidates.map(async (r) => {
          if (!input.workspaceRole) return true;
          if (r.data.workspaceRole) return r.data.workspaceRole === input.workspaceRole;
          // Old alerts have no role tag. Infer only when the legacy lease has one
          // unambiguous owner/landlord relationship for this account.
          if (r.data.type === 'saved_available' || !r.placeId) return input.workspaceRole === 'tenant';
          const leaseId = ctx.db.normalizeId('leases', r.placeId);
          const lease = leaseId ? await ctx.db.get(leaseId) : null;
          if (!lease) return input.workspaceRole === 'tenant';
          const tenant = lease.ownerId === identity.subject;
          const landlord = lease.landlordUserId === identity.subject;
          if (tenant && landlord) return false;
          return input.workspaceRole === (landlord ? 'landlord' : 'tenant');
        }));
        return candidates.filter((r, i) => allowed[i] && roleMatches[i]).map(r => withoutVisibility(r.data));
      }
      case 'saved': return (await ctx.db.query('favorites').withIndex('by_userId', q => q.eq('userId', identity.subject)).collect()).map(f => ({ userId: identity.subject, placeId: f.listingId, notifyWhenAvailable: true, savedAt: f.createdAt }));
      case 'rewards': {
        if (input.userId && input.userId !== identity.subject) throw new Error('Forbidden');
        return { points: 0, unlocked: false, events: [], config: DEFAULT_REWARD_CONFIG, insuranceConfig: DEFAULT_INSURANCE_CONFIG };
      }
      case 'announcement': { const lease = await leaseFor(ctx, text(input.placeId, 100)); allow(lease, identity); return { id: `announcement-${lease._id}`, placeId: lease._id, text: `${lease.title} in ${lease.city}. Contact the tenant for availability and terms.`, channel: 'whatsapp', status: 'drafted', createdAt: lease.createdAt || lease._creationTime }; }
      default: throw new Error('Unknown query');
    }
  },
});

export const write = mutation({
  args: { operation: v.string(), input: v.any() },
  handler: async (ctx, { operation, input }) => {
    const identity = await requireIdentity(ctx);
    if (!input || typeof input !== 'object' || Array.isArray(input) || JSON.stringify(input).length > 100000) throw new Error('Invalid input');
    await consume(ctx, identity, operation, 30);
    const uid = identity.subject;
    const now = Date.now();
    if (operation === 'createThread') {
      const lease = await leaseFor(ctx, text(input.placeId, 100));
      if (owns(lease, identity) || landlord(lease, identity)) throw new ConvexError("You are signed in as this listing's owner or landlord. Open Messages to reply to enquiries. To test an enquiry, use a separate account.");
      const profile = await ctx.db.query('profiles').withIndex('by_userId', (q: any) => q.eq('userId', uid)).unique();
      const prospectName = usableName(profile?.fullName) || usableName(identity.name);
      if (!prospectName) throw new ConvexError('Add your first and last name in Account settings before sending an inquiry. This lets the other person know who they are speaking with.');
      const key = `${lease._id}:${uid}`;
      const existing = await record(ctx, 'thread', key);
      if (existing) {
        const data = withVisibility(existing.data, uid, false, now);
        if (hiddenFor(existing.data, uid)) await ctx.db.patch(existing._id, { data });
        return withoutVisibility(data);
      }
      if (!['AVAILABLE','PENDING_HOLD','RESERVED_PENDING'].includes(lease.status) || leaseHasEnded(lease.leaseEndDate)) {
        throw new ConvexError('This listing is no longer available.');
      }
      return put(ctx, 'thread', key, uid, { id: key, placeId: lease._id, prospectId: uid, prospectName, status: 'open', handledBy: 'tenant', lastMessageAt: now, unreadFor: [], readAtByUser: { [uid]: now } }, lease._id);
    }
    if (operation === 'sendMessage' || operation === 'takeover' || operation === 'markThreadRead') {
      const { row, lease } = await authorizedThread(ctx, text(input.threadId, 200), identity);
      if (operation === 'markThreadRead') {
        await put(ctx, 'thread', row.key, row.ownerId, {
          ...row.data,
          unreadFor: (row.data.unreadFor || []).filter((id: string) => id !== uid),
          readAtByUser: { ...(row.data.readAtByUser || {}), [uid]: now },
        }, lease._id);
        return null;
      }
      if (operation === 'takeover') {
        allow(lease, identity, 'tenant');
        const thread = { ...row.data, handledBy: landlord(lease, identity) ? 'landlord' : 'tenant' };
        return put(ctx, 'thread', row.key, row.ownerId, thread, lease._id);
      }
      const profile = await ctx.db.query('profiles').withIndex('by_userId', (q: any) => q.eq('userId', uid)).unique();
      const authorName = usableName(profile?.fullName) || usableName(identity.name);
      const authorType = owns(lease, identity) ? 'tenant' : landlord(lease, identity) ? 'landlord' : 'prospect';
      if (authorType === 'prospect' && !authorName) throw new ConvexError('Add your first and last name in Account settings before sending a message. This lets the other person know who they are speaking with.');
      const body = text(input.body);
      const message = { id: `${now}-${row.key}-${Math.random().toString(36).slice(2)}`, threadId: row.key, authorId: uid, authorType, ...(authorName ? { authorName } : {}), body, createdAt: now };
      await put(ctx, 'message', message.id, uid, message, lease._id);
      const unreadFor = [lease.ownerId, row.ownerId].filter(id => id && id !== uid);
      const nextHiddenFor = { ...(row.data.hiddenFor || {}) };
      for (const participant of [...unreadFor, uid]) delete nextHiddenFor[participant];
      const thread = { ...row.data, lastMessageAt: now, unreadFor, hiddenFor: nextHiddenFor };
      await put(ctx, 'thread', row.key, row.ownerId, thread, lease._id);
      for (const recipient of thread.unreadFor) {
        const notification = { id: `${message.id}:${recipient}`, userId: recipient, type: 'message', placeId: lease._id, conversation: '/messages?thread=' + encodeURIComponent(row.key), body: 'You have a new message', createdAt: now };
        await put(ctx, 'notification', notification.id, recipient, notification, lease._id);
      }
      await ctx.scheduler.runAfter(2 * 60_000, (internal as any).emailAutomation.queueThreadMessageNotifications, { threadId: row.key });
      await ctx.scheduler.runAfter(2 * 60_000, (internal as any).whatsapp.queueThreadMessageNotifications, { threadId: row.key });
      return { message, thread };
    }
    if (operation === 'roomMessage' || operation === 'markRoomRead') {
      const lease = await homeRoom(ctx, await leaseFor(ctx, text(input.placeId, 100)));
      requireConnectedRoom(lease, identity);
      if (input.expectedTenantId !== undefined && input.expectedTenantId !== lease.ownerId) {
        throw new Error('The tenant has changed. Reopen the home chat before sending.');
      }
      const key = `place-room-${lease._id}`;
      const prior = await record(ctx, 'room-thread', key);
      const previous = roomScopeMatches(prior?.data, lease) ? prior.data : {};
      if (operation === 'markRoomRead') {
        if (!prior || !roomScopeMatches(prior.data, lease)) return null;
        if (typeof input.readThrough !== 'number' || !Number.isFinite(input.readThrough) || input.readThrough < 0) throw new Error('Invalid read state');
        const readThrough = Math.min(input.readThrough, previous.lastMessageAt || now);
        const readAtByUser = { ...(previous.readAtByUser || {}), [uid]: Math.max(previous.readAtByUser?.[uid] || 0, readThrough) };
        const unreadFor = (previous.unreadFor || []).filter((id: string) => id !== uid || readThrough < previous.lastMessageAt);
        await put(ctx, 'room-thread', key, lease.ownerId, { ...previous, readAtByUser, unreadFor }, lease._id);
        return null;
      }
      const recipient = uid === lease.ownerId ? lease.landlordUserId : lease.ownerId;
      const scope = { roomTenantId: lease.ownerId, roomLandlordId: lease.landlordUserId };
      const message = { id: crypto.randomUUID(), threadId: key, ...scope, authorId: uid, authorType: landlord(lease, identity) ? 'landlord' : 'tenant', body: text(input.body), createdAt: now };
      await put(ctx, 'message', message.id, uid, message, lease._id);
      await put(ctx, 'room-thread', key, lease.ownerId, {
        ...scope,
        // A shared room URL can outlive a tenancy. Start a separate email and
        // unread cycle whenever the pair changes, including for legacy rooms.
        roomScopeId: previous.roomScopeId || message.id,
        lastMessageAt: now, unreadFor: [recipient],
        readAtByUser: { ...(previous.readAtByUser || {}), [uid]: now },
      }, lease._id);
      await notify(ctx, recipient, lease._id, 'You have a new private tenant–landlord message.', '/messages?place=' + encodeURIComponent(lease._id) + (recipient === lease.landlordUserId ? '&workspace=landlord' : ''), 'message');
      await ctx.scheduler.runAfter(2 * 60_000, internal.emailAutomation.queueThreadMessageNotifications, { threadId: key });
      return message;
    }
    if (operation === 'hideThread' || operation === 'restoreThread') {
      const { row, lease } = await authorizedThread(ctx, text(input.threadId, 200), identity);
      const data = withVisibility(row.data, uid, operation === 'hideThread', now);
      if (operation === 'hideThread') {
        data.unreadFor = (data.unreadFor || []).filter((id: string) => id !== uid);
        data.readAtByUser = { ...(data.readAtByUser || {}), [uid]: now };
      }
      await put(ctx, 'thread', row.key, row.ownerId, data, lease._id);
      return withoutVisibility(data);
    }
    if (operation === 'hideMessage' || operation === 'restoreMessage') {
      const row = await record(ctx, 'message', text(input.messageId, 400));
      if (!row) throw new Error('Message not found');
      const threadId = text(row.data.threadId, 400);
      if (threadId.startsWith('place-room-')) {
        const lease = await homeRoom(ctx, await leaseFor(ctx, row.placeId || threadId.slice('place-room-'.length)));
        requireConnectedRoom(lease, identity);
        if (!roomScopeMatches(row.data, lease)) throw new Error('Forbidden');
      } else {
        await authorizedThread(ctx, threadId, identity);
      }
      const data = withVisibility(row.data, uid, operation === 'hideMessage', now);
      await put(ctx, 'message', row.key, row.ownerId, data, row.placeId);
      return withoutVisibility(data);
    }
    if (operation === 'hideNotification' || operation === 'restoreNotification') {
      const row = await record(ctx, 'notification', text(input.id, 400));
      const ownsNotification = row && (row.ownerId === uid || (identity.emailVerified === true && identity.email && row.ownerId === `email:${identity.email.toLowerCase()}`));
      if (!row || !ownsNotification || !await visibleWorkspaceNotification(ctx, row.data, uid)) throw new Error('Forbidden');
      const data = withVisibility(row.data, uid, operation === 'hideNotification', now);
      await put(ctx, 'notification', row.key, row.ownerId, data, row.placeId);
      return withoutVisibility(data);
    }
    if (operation === 'markRead') {
      const row = await record(ctx, 'notification', text(input.id, 400));
      if (!row || (row.ownerId !== uid && !(identity.emailVerified === true && identity.email && row.ownerId === `email:${identity.email.toLowerCase()}`))) throw new Error('Forbidden');
      if (!await visibleWorkspaceNotification(ctx, row.data, uid)) throw new Error('Forbidden');
      await put(ctx, 'notification', row.key, row.ownerId, { ...row.data, readAt: now }, row.placeId); return null;
    }
    if (operation === 'toggleSaved') {
      const lease = await leaseFor(ctx, text(input.placeId, 100));
      const existing = await ctx.db.query('favorites').withIndex('by_user_listing', q => q.eq('userId', uid).eq('listingId', lease._id)).unique();
      if (existing) { await ctx.db.delete(existing._id); return { saved: false }; }
      await ctx.db.insert('favorites', { userId: uid, listingId: lease._id, createdAt: now }); return { saved: true };
    }
    if (operation === 'availability') {
      if (typeof input.isAvailable !== 'boolean') throw new Error('Invalid availability');
      const quiet = input.quietHours;
      if (quiet && (typeof quiet.enabled !== 'boolean' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(quiet.start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(quiet.end))) throw new Error('Invalid quiet hours');
      const settings = { isAvailable: input.isAvailable, ...(quiet ? { quietHours: { enabled: quiet.enabled, start: quiet.start, end: quiet.end } } : {}) };
      await put(ctx, 'settings', uid, uid, settings);
      return { id: uid, name: identity.name || 'Name unavailable', email: identity.email || '', role: 'prospect', avatar: identity.pictureUrl || '', isVerified: false, ...settings };
    }
    if (operation === 'acceptInvitation') {
      throw new Error('Use the verified invitation acceptance service');
    }
    const lease = await leaseFor(ctx, text(input.placeId, 100));
    if (lease.status === 'TRANSFERRED' && operation !== 'shareAnnouncement') {
      throw new Error('This handover is complete. The original listing is read-only.');
    }
    if (operation === 'invitation') {
      if (input.role !== 'landlord') throw new Error('Ownership transfers require the takeover workflow');
      allow(lease, identity, 'tenant');
      if (!['tenant','landlord'].includes(input.role) || typeof input.email !== 'string' || input.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) throw new Error('Invalid invitation');
      const locale = input.locale === 'pl' ? 'pl' : 'en';
      await rememberEmailContact(ctx, identity, locale);
      // Automated tests use the reserved .test TLD to inspect the queued record without contacting Resend.
      return createLandlordInvitation(ctx, {
        lease,
        ownerId: uid,
        ownerName: identity.name,
        email: input.email,
        locale,
        scheduleDelivery: input.scheduleDelivery !== false,
      });
    }
    if (operation === 'revokeInvitation') {
      allow(lease, identity, 'tenant');
      const row = await findInvitation(ctx, text(input.token, 200));
      if (!row || row.placeId !== lease._id || row.ownerId !== uid || row.data.acceptedAt) throw new Error('Invalid invitation');
      if (!row.data.revokedAt) {
        await ctx.db.patch(row._id, { data: { ...row.data, revokedAt: now, status: 'revoked' } });
      }
      return { success: true };
    }
    if (operation === 'deletePlace') {
      allow(lease, identity, 'tenant');
      await removeLease(ctx, lease);
      return true;
    }
    if (lease.status === 'APPROVED' && ['updatePlace', 'approveReplacement', 'requestExit', 'cancelExit', 'decideExit', 'checklist'].includes(operation)) {
      throw new Error('Resolve the active handover before changing this listing.');
    }
    const state = { ...(lease.placeState || {}) };
    if (operation === 'requestExit') { allow(lease, identity, 'tenant'); if (!/^\d{4}-\d{2}-\d{2}$/.test(input.leaveDate) || Number.isNaN(Date.parse(input.leaveDate))) throw new Error('Invalid leave date'); if (state.status === 'exit_requested') throw new Error('Exit already requested'); state.status = 'exit_requested'; state.leaveDate = input.leaveDate; state.exitNotes = typeof input.notes === 'string' ? text(input.notes, 2000) : ''; }
    else if (operation === 'cancelExit') { allow(lease, identity, 'tenant'); if (state.status !== 'exit_requested') throw new Error('No pending exit'); state.status = 'occupied'; }
    else if (operation === 'decideExit') { allow(lease, identity, 'landlord'); if (state.status !== 'exit_requested') throw new Error('No pending exit'); if (!['approve','decline','suggest_date'].includes(input.decision)) throw new Error('Invalid decision'); state.status = input.decision === 'approve' ? 'available_for_takeover' : 'occupied'; if (input.decision === 'suggest_date') { if (!/^\d{4}-\d{2}-\d{2}$/.test(input.reasonOrDate)) throw new Error('Invalid date'); state.leaveDate = input.reasonOrDate; } }
    else if (operation === 'approveReplacement') {
      allow(lease, identity, 'landlord');
      const placeThreads = await ctx.db
        .query('domainRecords')
        .withIndex('by_place', (q: any) => q.eq('kind', 'thread').eq('placeId', lease._id))
        .collect();
      const thread = placeThreads.find((r) => r.ownerId === input.prospectId);
      if (!thread) throw new Error('Prospect has not requested this place');
      state.replacementProspectId = thread.ownerId;
      state.status = 'reserved';
    }
    else if (operation === 'checklist') { allow(lease, identity); const checks = { ...(state.handoverChecklist || {}) }; for (const key of ['agreementSigned','depositTransferred','keysHandedOver','meldunekCompleted']) if (key in input.checklist) { if (typeof input.checklist[key] !== 'boolean') throw new Error('Invalid checklist'); checks[key] = input.checklist[key]; } state.handoverChecklist = checks; }
    else if (operation === 'updatePlace') {
      allow(lease, identity, 'tenant'); const data = input.updates;
      const patch: any = {};
      const mapping: any = { title: 'title', address: 'address', district: 'district', city: 'city', rules: 'description', roomType: 'roomType', commuteNote: 'distanceToCampus', availableFrom: 'moveInDate', leaseEndDate: 'leaseEndDate' };
      for (const [source, target] of Object.entries(mapping)) if (source in data) {
        if (source === 'commuteNote') {
          const normalized = normalizeSchoolDistance(data[source]);
          if (data[source]?.trim() && !normalized) throw new Error('Enter the travel time to school in minutes');
          patch[target as string] = normalized || undefined;
        } else {
          patch[target as string] = source === 'rules' && data[source] === '' ? '' : text(data[source], source === 'rules' ? 10000 : 500);
        }
      }
      for (const [source, target] of Object.entries({ rentPLN: 'monthlyRent', czynszPLN: 'czynszAdmin', depositPLN: 'deposit' })) if (source in data) { validateMoney(data[source], source === 'rentPLN', source === 'rentPLN' ? 100000 : 1000000); patch[target] = data[source]; }
      if ('occupancyStatus' in data) {
        if (!['occupied', 'vacant'].includes(data.occupancyStatus)) throw new Error('Choose occupied or vacant');
        patch.occupancyStatus = data.occupancyStatus;
      }
      if (patch.moveInDate !== undefined && patch.moveInDate !== lease.moveInDate || patch.leaseEndDate !== undefined && patch.leaseEndDate !== lease.leaseEndDate) {
        if (['APPROVED', 'LEASED', 'TRANSFERRED'].includes(lease.status)) throw new Error('Resolve the active handover before changing its dates');
        if (!validLeaseDates(patch.moveInDate ?? lease.moveInDate, patch.leaseEndDate ?? lease.leaseEndDate) || leaseHasEnded(patch.leaseEndDate ?? lease.leaseEndDate)) throw new Error('Lease end must be after the proposed takeover date and must not have passed');
      }
      await ctx.db.patch(lease._id, patch);
      await syncLegacyLeaseToPropertyV2(ctx, lease._id, {
        actorId: identity.subject,
        action: 'property_updated',
        source: 'domain_update_place',
      });
      return toPlace(await ctx.db.get(lease._id), identity);
    }
    else if (operation === 'shareAnnouncement') { allow(lease, identity); const announcement = { id: `announcement-${lease._id}`, placeId: lease._id, text: `${lease.title} in ${lease.city}. Contact the tenant for availability and terms.`, channel: 'whatsapp', status: 'drafted', createdAt: now }; return { channelUrl: `https://wa.me/?text=${encodeURIComponent(announcement.text)}`, announcement }; }
    else throw new Error('Unknown mutation');
    await ctx.db.patch(lease._id, { placeState: state });
    if (operation === 'requestExit') await notify(ctx, lease.landlordUserId, lease._id, 'The tenant requested an early exit. Review the request in My Place.');
    if (operation === 'decideExit') await notify(ctx, lease.ownerId, lease._id, 'Your landlord responded to your exit request. Review the decision in My Place.');
    if (operation === 'approveReplacement') await notify(ctx, state.replacementProspectId, lease._id, 'The landlord approved your replacement request. Confirm the agreement and deposit arrangements directly.');
    return toPlace(await ctx.db.get(lease._id), identity);
  },
});

export async function removeLease(ctx: any, lease: any) {
  if (lease.status === 'APPROVED') throw new Error('Cancel the approval or finish the handover before deleting this listing.');
  if (lease.status === 'TRANSFERRED') throw new Error('A transferred home cannot be deleted by its former tenant.');
  await archivePropertyForDeletedLease(ctx, lease._id, lease.ownerId);
  await ctx.db.delete(lease._id);
  const placeRecordKinds = ['thread', 'room-thread', 'message', 'application', 'invitation', 'workflow-event', 'notification', 'report'];
  for (const kind of placeRecordKinds) {
    for (const row of await ctx.db.query('domainRecords').withIndex('by_place', (q: any) => q.eq('kind', kind).eq('placeId', lease._id)).collect()) {
      await ctx.db.delete(row._id);
    }
  }
  for (const row of await ctx.db.query('favorites').withIndex('by_listingId', (q: any) => q.eq('listingId', lease._id)).collect()) await ctx.db.delete(row._id);
  for (const row of await ctx.db.query('inquiries').withIndex('by_listingId', (q: any) => q.eq('listingId', lease._id)).collect()) await ctx.db.delete(row._id);
  for (const row of await ctx.db.query('aiMessages').withIndex('by_listing', (q: any) => q.eq('listingId', lease._id)).collect()) await ctx.db.delete(row._id);
  if (lease.images?.length) {
    const remaining = await ctx.db.query('leases').collect();
    for (const url of lease.images) {
      if (remaining.some((other: any) => other.images?.includes(url))) continue;
      const upload = await ctx.db.query('uploads').withIndex('by_url', (q: any) => q.eq('url', url)).unique();
      if (upload && upload.ownerId === lease.ownerId) { await ctx.storage.delete(upload.storageId); await ctx.db.delete(upload._id); }
    }
  }
}

/** Verify the recipient with Clerk before committing a property permission change. */
export const acceptInvitationVerified = action({
  args: { token: v.string(), locale: v.optional(v.string()) },
  handler: async (ctx, args): Promise<any> => {
    const identity = await requireIdentity(ctx);
    await ctx.runMutation(internal.domain.quota, { operation: 'landlord-invitation-accept', limit: 10 });
    const result = await lookupClerkContact(identity.subject, process.env.CLERK_SECRET_KEY);
    if (!result.ok) throw new Error('Verified account email required');
    return ctx.runMutation((internal as any).domain.acceptInvitationInternal, {
      token: args.token,
      locale: args.locale,
      subject: identity.subject,
      email: result.contact.email,
    });
  },
});

export const acceptInvitationInternal = internalMutation({
  args: { token: v.string(), locale: v.optional(v.string()), subject: v.string(), email: v.string() },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    if (identity.subject !== args.subject) throw new Error('Forbidden');
    const now = Date.now();
    const row = await findInvitation(ctx, text(args.token, 200));
    const recipient = args.email.trim().toLowerCase();
    if (
      !row ||
      row.data.role !== 'landlord' ||
      row.data.acceptedAt ||
      row.data.revokedAt ||
      typeof row.data.createdAt !== 'number' ||
      now - row.data.createdAt >= 7 * 86400000 ||
      typeof row.data.email !== 'string' ||
      recipient !== row.data.email.toLowerCase()
    ) throw new Error('Invalid or expired invitation');

    const lease = await leaseFor(ctx, row.placeId);
    if (row.ownerId !== lease.ownerId || args.subject === lease.ownerId) throw new Error('Invalid or expired invitation');
    if (lease.landlordUserId && lease.landlordUserId !== args.subject) throw new Error('Landlord reassignment requires review');

    const contact = await rememberEmailContact(ctx, { ...identity, email: recipient, emailVerified: true }, args.locale);
    if (!contact) throw new Error('Verified active account required');
    await ctx.db.patch(lease._id, { landlordUserId: args.subject, landlordContactEmail: recipient, landlordEmailPending: false });
    await ctx.db.patch(row._id, { data: { ...row.data, acceptedAt: now, acceptedBy: args.subject, status: 'authorized' } });
    await syncLegacyLeaseToPropertyV2(ctx, lease._id, {
      actorId: args.subject,
      action: 'landlord_relationship_authorized',
      source: 'landlord_invitation_accept',
    });
    // Requests can arrive before the landlord accepts. Surface only current
    // requests in the landlord's home chat, never the tenant's enquiry thread.
    const requests = await ctx.db.query('domainRecords')
      .withIndex('by_place', q => q.eq('kind', 'application').eq('placeId', lease._id))
      .order('desc').collect();
    let nextRequest: string | undefined;
    for (const request of requests) {
      if (request.data.status !== 'requested' || !(request.data.expiresAt > now)) continue;
      if (request.ownerId === args.subject) {
        await ctx.db.patch(request._id, { data: { ...request.data, status: 'withdrawn', updatedAt: now } });
        continue;
      }
      const path = conversationPath(lease._id, request.ownerId, true, request._id);
      nextRequest ??= path;
      await notify(ctx, args.subject, lease._id, 'A takeover request is ready in Messages.', path);
    }
    return { success: true, destination: nextRequest || '/landlord?listing=' + encodeURIComponent(lease._id) };
  },
});
