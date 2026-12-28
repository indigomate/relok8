import { activeWorkspaceRelationships } from './propertiesV2';
import { normalizeVerifiedEmail } from './lib/clerkIdentity';
import { conversationPath } from './lib/conversations';
import { tenantHome, homeTenantId } from './lib/tenantHome';
import { validLeaseDates, leaseHasEnded, publicLeaseAvailability } from '../src/utils/leaseTiming';
import { query, mutation, action, internalQuery, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { internal } from './_generated/api';
import { lookupClerkContact } from './lib/clerkIdentity';
import { findInvitation } from './lib/invitations';
import {
  requireIdentity,
  isLandlord,
  requireOwner,
  requireLandlord,
  requireAdmin,
} from "./lib/auth";
import { consume } from "./domain";
import { queueEmailDelivery } from './emails';
import {
  emailLocale,
  getEmailContact,
  rememberEmailContact,
  type EmailContact,
} from './lib/emailContacts';
import { RELOK8_LAUNCH_PRICING } from '../src/config/pricing';
import { appOrigin } from './lib/appUrl';
import { syncLegacyLeaseToPropertyV2, recordPropertyAudit } from './lib/propertySync';
import { applicationNextAction, applicationReminderAt } from './lib/applicationTimeline';
import { housingTerms, housingTermsVersion, sameHousingTerms } from './lib/listingTerms';

const APP_ORIGIN = appOrigin();

function emailDate(timestamp: number, locale: 'en' | 'pl') {
  return new Intl.DateTimeFormat(locale === 'pl' ? 'pl-PL' : 'en-GB', {
    dateStyle: 'long',
    timeZone: 'Europe/Warsaw',
  }).format(new Date(timestamp));
}

async function queueWorkflowEmail(ctx: any, args: Parameters<typeof queueEmailDelivery>[1]) {
  return queueEmailDelivery(ctx, {
    ...args,
    // Reserved test recipients never leave the test runner.
    scheduleDelivery: !args.recipient.endsWith('.test'),
  });
}

async function workflowContacts(ctx: any, l: any, application: any, _fallbackLocale: unknown) {
  const applicant = application ? await getEmailContact(ctx, application.ownerId) : null;
  const tenant = await getEmailContact(ctx, l.ownerId);
  const landlordProfile = await getEmailContact(ctx, l.landlordUserId);
  const landlord: EmailContact | null = landlordProfile;
  return [
    { role: 'applicant', contact: applicant },
    { role: 'tenant', contact: tenant },
    { role: 'landlord', contact: landlord },
  ].filter((entry): entry is { role: string; contact: EmailContact } => !!entry.contact);
}
const expired = (r: any) =>
  r.data.status === "requested" && r.data.expiresAt < Date.now();
async function placeRecords(ctx: any, kind: string, placeId: string) {
  return ctx.db
    .query("domainRecords")
    .withIndex("by_place", (q: any) => q.eq("kind", kind).eq("placeId", placeId))
    .collect();
}
async function lease(ctx: any, id: string) {
  const key = ctx.db.normalizeId("leases", id);
  const l = key ? await ctx.db.get(key) : null;
  if (!l) throw new Error("Listing unavailable");
  return l;
}
async function event(ctx: any, placeId: string, uid: string, action: string) {
  await ctx.db.insert("domainRecords", {
    kind: "workflow-event",
    key: crypto.randomUUID(),
    ownerId: uid,
    placeId,
    data: { action, at: Date.now(), actor: uid },
  });
}
async function applicationEvent(
  ctx: any,
  applicationId: any,
  leaseId: any,
  type: 'requested' | 'approved' | 'declined' | 'withdrawn' | 'cancelled' | 'expired' | 'confirmation_updated' | 'completed' | 'terms_confirmed',
  details: { role?: 'applicant' | 'tenant' | 'landlord'; step?: 'documents' | 'deposit' | 'keys'; confirmed?: boolean } = {},
) {
  await ctx.db.insert('applicationEvents', { applicationId, leaseId, type, ...details, createdAt: Date.now() });
}
function applicationTimeline(record: any, history: any[]) {
  const entries = history.filter(entry => entry.applicationId === record._id)
    .map(entry => ({ type: entry.type, role: entry.role, step: entry.step, confirmed: entry.confirmed, createdAt: entry.createdAt }));
  if (!entries.some(entry => entry.type === 'requested')) {
    entries.push({ type: 'requested', role: undefined, step: undefined, confirmed: undefined, createdAt: record.data.createdAt });
  }
  const currentStatus = expired(record) ? 'expired' : record.data.status;
  if (['approved', 'declined', 'withdrawn', 'cancelled', 'expired', 'completed'].includes(currentStatus) &&
      !entries.some(entry => entry.type === currentStatus)) {
    entries.push({ type: currentStatus, role: undefined, step: undefined, confirmed: undefined,
      createdAt: currentStatus === 'expired' ? record.data.expiresAt : record.data.updatedAt });
  }
  return entries.sort((a, b) => a.createdAt - b.createdAt);
}
async function notify(
  ctx: any,
  recipient: string | undefined,
  placeId: string,
  body: string,
  conversation?: string,
  dedupeKey?: string,
) {
  if (!recipient) return;
  if (dedupeKey && await ctx.db.query('domainRecords').withIndex('by_key', (q: any) => q.eq('kind', 'notification').eq('key', dedupeKey)).unique()) return;
  const id = dedupeKey || crypto.randomUUID();
  await ctx.db.insert("domainRecords", {
    kind: "notification",
    key: id,
    ownerId: recipient,
    placeId,
    data: {
      id,
      userId: recipient,
      placeId,
      body,
      ...(conversation ? { conversation } : {}),
      type: "system",
      createdAt: Date.now(),
    },
  });
}
export const workspaceAccess = query({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const connected = await ctx.db.query('leases').withIndex('by_landlord_user', q => q.eq('landlordUserId', identity.subject)).first();
    const relationships = await activeWorkspaceRelationships(ctx, identity.subject);
    const profile = await ctx.db.query('profiles').withIndex('by_userId', q => q.eq('userId', identity.subject)).first();
    const verifiedEmail = normalizeVerifiedEmail(identity.email, identity.emailVerified);
    const testAccount = profile?.accountStatus !== 'deleted' && (verifiedEmail
      ? verifiedEmail === 'judymissi@gmail.com'
      : identity.emailVerified !== false && (!identity.email || identity.email.toLowerCase() === profile?.email) && profile?.dualWorkspaceTestAccount === true);
    const landlord = !!connected || relationships.some(r => ['landlord', 'manager', 'representative'].includes(r.relationshipType) &&
      r.permissions.some((permission: string) => ['view_tenancy', 'manage_listing'].includes(permission)));
    const ownedHome = await ctx.db.query('leases').withIndex('by_owner', q => q.eq('ownerId', identity.subject)).first();
    const tenant = !!ownedHome || relationships.some(r => r.relationshipType === 'tenant');
    // Entry-point discovery only. Every property query/mutation still checks its own relationship.
    const landlordEnabled = landlord || !!profile?.landlordOnboardedAt || testAccount;
    return { landlord: landlordEnabled, tenant: tenant || testAccount, canSwitch: testAccount || (landlordEnabled && tenant), testAccount };

  },
});

export const activity = query({
  args: { workspace: v.optional(v.union(v.literal('landlord'), v.literal('tenant'), v.literal('messages'), v.literal('properties'))) },
  handler: async (ctx, args) => {
    const u = await requireIdentity(ctx);
    const landlordLeases = args.workspace === 'tenant'
      ? []
      : await ctx.db.query('leases').withIndex('by_landlord_user', (q) => q.eq('landlordUserId', u.subject)).collect();
    const ownedLeases = (args.workspace === 'landlord' || args.workspace === 'properties')
      ? []
      : await ctx.db.query('leases').withIndex('by_owner', (q) => q.eq('ownerId', u.subject)).collect();
    const myApps = (args.workspace === 'landlord' || args.workspace === 'properties')
      ? []
      : await ctx.db.query('domainRecords').withIndex('by_owner', (q) => q.eq('kind', 'application').eq('ownerId', u.subject)).collect();

    const leaseById = new Map<string, any>();
    for (const l of [...landlordLeases, ...ownedLeases]) {
      leaseById.set(String(l._id), l);
    }
    for (const app of myApps) {
      if (!app.placeId || leaseById.has(app.placeId)) continue;
      const key = ctx.db.normalizeId('leases', app.placeId);
      const found = key ? await ctx.db.get(key) : null;
      if (found) leaseById.set(String(found._id), found);
    }
    const relevantLeases = [...leaseById.values()].filter((l) => (
      (args.workspace === 'landlord' || args.workspace === 'properties')
        ? isLandlord(l, u)
        : l.ownerId === u.subject ||
          (args.workspace !== 'tenant' && isLandlord(l, u)) ||
          myApps.some((r: any) => r.placeId === l._id)
    ));

    const leaseDetails = await Promise.all(relevantLeases.map(async (l) => {
      const owner = args.workspace !== 'landlord' && args.workspace !== 'properties' && l.ownerId === u.subject;
      const landlord = args.workspace !== 'tenant' && isLandlord(l, u);
      const [appsForLease, invitesForLease, applicationHistory] = await Promise.all([
        args.workspace === 'properties' ? Promise.resolve([]) : placeRecords(ctx, 'application', l._id),
        owner && args.workspace !== 'messages' ? placeRecords(ctx, 'invitation', l._id) : Promise.resolve([]),
        args.workspace === 'properties' ? Promise.resolve([]) : ctx.db.query('applicationEvents').withIndex('by_lease', (q: any) => q.eq('leaseId', l._id)).collect(),
      ]);
      const visibleApps = appsForLease.filter((r: any) => owner || landlord || r.ownerId === u.subject);
      const latestInvitation = invitesForLease
        .filter((invitation: any) => invitation.ownerId === l.ownerId)
        .sort((left: any, right: any) => (right.data?.createdAt || 0) - (left.data?.createdAt || 0))[0];
      const tenantId = landlord ? await homeTenantId(ctx, l) : undefined;
      return { l, owner, landlord, tenantId, visibleApps, latestInvitation, applicationHistory };
    }));

    const userIdsToLoad = new Set<string>();
    for (const entry of leaseDetails) {
      if (entry.tenantId) userIdsToLoad.add(entry.tenantId);
      for (const app of entry.visibleApps) userIdsToLoad.add(app.ownerId);
    }
    const profileDocs = await Promise.all([...userIdsToLoad].map((userId) => (
      ctx.db.query('profiles').withIndex('by_userId', (q) => q.eq('userId', userId)).unique()
    )));
    const names = new Map(profileDocs.filter(Boolean).map((profile: any) => [profile.userId, profile.fullName]));

    return leaseDetails.map(({ l, owner, landlord, tenantId, visibleApps, latestInvitation, applicationHistory }) => ({
      id: l._id,
      occupancyStatus: l.occupancyStatus,
      moveInDate: l.moveInDate,
      leaseEndDate: l.leaseEndDate,
      title: l.title,
      city: l.city,
      address: landlord && args.workspace !== 'messages' ? l.address : undefined,
      tenantDisplayName: landlord && tenantId ? names.get(tenantId) ||
        (l.status === 'TRANSFERRED' ? visibleApps.find((r: any) => r.ownerId === tenantId && r.data.status === 'completed')?.data.name : l.currentTenant?.name) : undefined,
      rentPLN: landlord ? l.monthlyRent : undefined,
      status: l.status,
      permission: (l.placeState as any)?.advertisingPermission === true,
      owner,
      landlord,
      landlordPhone: owner && args.workspace !== 'messages' ? l.landlordContactPhone : undefined,
      landlordEmail: owner && args.workspace !== 'messages' ? l.landlordContactEmail : undefined,
      landlordConnected: !!l.landlordUserId,
      landlordEmailPending: owner && !l.landlordUserId && !l.landlordContactEmail,
      landlordInvitationStatus: owner ? latestInvitation?.data?.status : undefined,
      applications: visibleApps.map((r: any) => {
        const status = expired(r) ? 'expired' : r.data.status;
        const termsNeedReview = status === 'requested' && !sameHousingTerms(r.data.termsSnapshot, housingTerms(l));
        const nextAction = applicationNextAction(
          { ...r.data, status }, landlord ? 'landlord' : owner ? 'tenant' : 'applicant',
          !!l.landlordUserId, publicLeaseAvailability(l).requestable, termsNeedReview,
        );
        return ({
        id: r._id,
        applicantId: r.ownerId,
        ...r.data,
        name: names.get(r.ownerId) || r.data.name,
        status,
        termsNeedReview,
        termsSnapshot: r.data.termsSnapshot,
        currentTerms: status === 'requested' ? housingTerms(l) : undefined,
        nextAction,
        nextReminderAt: applicationReminderAt(r.data, nextAction),
        timeline: applicationTimeline(r, applicationHistory),
      });
      }),
      events: [],
    }));
  },
});
export const expireApplications = internalMutation({
  args: { cursor: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const now = Date.now();
    const page = await ctx.db.query('domainRecords')
      .withIndex('by_kind', q => q.eq('kind', 'application'))
      .paginate({ cursor: args.cursor ?? null, numItems: 100 });
    let expiredCount = 0;
    for (const application of page.page) {
      if (application.data.status !== 'requested' || application.data.expiresAt >= now || !application.placeId) continue;
      const leaseId = ctx.db.normalizeId('leases', application.placeId);
      const listing = leaseId ? await ctx.db.get(leaseId) : null;
      await ctx.db.patch(application._id, { data: { ...application.data, status: 'expired', updatedAt: now } });
      if (listing) {
        await applicationEvent(ctx, application._id, listing._id, 'expired');
        await notify(ctx, application.ownerId, listing._id,
          'Your takeover request expired. See Messages for the next step.',
          conversationPath(listing._id, application.ownerId, false, application._id));
      }
      expiredCount += 1;
    }
    if (!page.isDone) await ctx.scheduler.runAfter(0, (internal as any).workflow.expireApplications, { cursor: page.continueCursor });
    return { expiredCount, isDone: page.isDone };
  },
});
export const queueApplicationReminders = internalMutation({
  args: { cursor: v.optional(v.string()), now: v.optional(v.number()), enabled: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    if (args.enabled === false || (args.enabled !== true && process.env.WORKFLOW_REMINDERS_ENABLED !== 'true'))
      return { queued: 0, isDone: true, disabled: true };
    const now = args.now ?? Date.now();
    const page = await ctx.db.query('domainRecords')
      .withIndex('by_kind', q => q.eq('kind', 'application'))
      .paginate({ cursor: args.cursor ?? null, numItems: 100 });
    let queued = 0;
    for (const application of page.page) {
      if (!application.placeId || !['requested', 'approved'].includes(application.data.status) ||
          (application.data.status === 'requested' && application.data.expiresAt <= now)) continue;
      const leaseId = ctx.db.normalizeId('leases', application.placeId);
      const listing = leaseId ? await ctx.db.get(leaseId) : null;
      if (!listing) continue;
      const termsNeedReview = !sameHousingTerms(application.data.termsSnapshot, housingTerms(listing));
      const recipients = [
        { role: 'applicant' as const, userId: application.ownerId },
        { role: 'tenant' as const, userId: listing.ownerId },
        { role: 'landlord' as const, userId: listing.landlordUserId },
      ];
      for (const recipient of recipients) {
        if (!recipient.userId) continue;
        const action = applicationNextAction(application.data, recipient.role, !!listing.landlordUserId,
          publicLeaseAvailability(listing, now).requestable, termsNeedReview);
        const reminderAt = applicationReminderAt(application.data, action);
        if (reminderAt === undefined || reminderAt > now) continue;
        const profile = await ctx.db.query('profiles').withIndex('by_userId', q => q.eq('userId', recipient.userId!)).unique();
        if (profile?.accountStatus === 'deleted') continue;
        const bodies: Record<string, [string, string]> = {
          review_request: ['A takeover request is waiting for your review.', 'Wniosek o przejęcie najmu czeka na Twoją decyzję.'],
          confirm_terms: ['The housing terms changed. Review them in Messages.', 'Warunki najmu się zmieniły. Sprawdź je w Wiadomościach.'],
          connect_landlord: ['Connect your landlord to continue the takeover request.', 'Połącz się z wynajmującym, aby kontynuować wniosek.'],
          update_listing: ['Update your listing so the takeover request can continue.', 'Zaktualizuj ogłoszenie, aby wniosek mógł być kontynuowany.'],
          confirm_documents: ['A handover step is waiting for your confirmation.', 'Etap przekazania czeka na Twoje potwierdzenie.'],
          confirm_deposit: ['A handover step is waiting for your confirmation.', 'Etap przekazania czeka na Twoje potwierdzenie.'],
          confirm_keys: ['A handover step is waiting for your confirmation.', 'Etap przekazania czeka na Twoje potwierdzenie.'],
        };
        const body = bodies[action]?.[profile?.locale === 'pl' ? 1 : 0] || '';
        const dedupeKey = `application-reminder:${String(application._id).replace(/[^A-Za-z0-9_.-]/g, '_')}:${recipient.role}:${action}`;
        const exists = await ctx.db.query('domainRecords').withIndex('by_key', q => q.eq('kind', 'notification').eq('key', dedupeKey)).unique();
        if (exists) continue;
        await notify(ctx, recipient.userId, listing._id, body,
          conversationPath(listing._id, application.ownerId, recipient.role === 'landlord', application._id), dedupeKey);
        if (profile?.email && profile.emailListingReminders !== false) {
          const locale = emailLocale(profile.locale);
          const labels: Record<string, [string, string]> = {
            review_request: ['Review the takeover request', 'Sprawdź wniosek o przejęcie najmu'],
            confirm_terms: ['Review the current housing terms', 'Sprawdź aktualne warunki najmu'],
            connect_landlord: ['Connect the landlord', 'Połącz się z wynajmującym'],
            update_listing: ['Update the listing', 'Zaktualizuj ogłoszenie'],
            confirm_documents: ['Confirm the agreement', 'Potwierdź umowę'],
            confirm_deposit: ['Confirm the deposit arrangements', 'Potwierdź ustalenia dotyczące kaucji'],
            confirm_keys: ['Confirm the handover and keys', 'Potwierdź przekazanie i klucze'],
          };
          await queueWorkflowEmail(ctx, {
            idempotencyKey: dedupeKey,
            userId: recipient.userId,
            recipient: profile.email,
            template: 'workflow_reminder',
            locale,
            templateData: {
              recipientName: profile.fullName,
              listingTitle: listing.title,
              stepLabel: labels[action]?.[locale === 'pl' ? 1 : 0] || action,
              actionKey: action,
              participantRole: recipient.role,
              ctaUrl: `${APP_ORIGIN}${locale === 'pl' ? '/pl' : ''}${conversationPath(listing._id, application.ownerId, recipient.role === 'landlord', application._id)}`,
            },
            relatedId: String(application._id),
          });
        }
        queued += 1;
      }
    }
    if (!page.isDone) await ctx.scheduler.runAfter(0, (internal as any).workflow.queueApplicationReminders,
      { cursor: page.continueCursor, now, enabled: args.enabled });
    return { queued, isDone: page.isDone };
  },
});
export const request = mutation({
  args: {
    listingId: v.string(),
    message: v.string(),
    termsAccepted: v.optional(v.boolean()),
    termsVersion: v.optional(v.string()),
    locale: v.optional(v.union(v.literal('en'), v.literal('pl'))),
  },
  handler: async (ctx, a) => {
    const u = await requireIdentity(ctx);
    await rememberEmailContact(ctx, u, a.locale);
    await consume(ctx, u, "application", 10);
    const l = await lease(ctx, a.listingId);
    if (!validLeaseDates(l.moveInDate, l.leaseEndDate) || leaseHasEnded(l.leaseEndDate)) throw new Error("Current lease has ended or its dates need updating");
    if (l.ownerId === u.subject || isLandlord(l, u))
      throw new Error("You cannot apply to your own listing");
    if (!publicLeaseAvailability(l).requestable)
      throw new Error("Listing is not accepting applications");
    if (!a.message.trim() || a.message.length > 3000)
      throw new Error(
        "Describe your proposed move-in and viewing arrangements",
      );
    if (!a.termsAccepted) throw new Error('Review the advertised housing terms before requesting approval');
    const reviewedTerms = housingTerms(l);
    if (a.termsVersion !== housingTermsVersion(reviewedTerms))
      throw new Error('The housing terms changed. Review the current listing and try again');
    const existing = (await placeRecords(ctx, "application", l._id)).find(
      (r: any) =>
        r.ownerId === u.subject &&
        ["requested", "approved", "completed"].includes(r.data.status) &&
        !expired(r),
    );
    const threadId = l._id + ':' + u.subject;
    const thread = await ctx.db.query('domainRecords').withIndex('by_key', q => q.eq('kind','thread').eq('key',threadId)).unique();
    if (existing) {
      if (thread?.data.hiddenFor?.[u.subject]) {
        const hiddenFor = { ...thread.data.hiddenFor };
        delete hiddenFor[u.subject];
        await ctx.db.patch(thread._id, { data: { ...thread.data, hiddenFor } });
      }
      return existing._id;
    }
    const now = Date.now();
    if(!thread) await ctx.db.insert('domainRecords',{kind:'thread',key:threadId,ownerId:u.subject,placeId:l._id,data:{id:threadId,placeId:l._id,prospectId:u.subject,prospectName:u.name||'Name unavailable',status:'open',handledBy:'tenant',lastMessageAt:now,unreadFor:[l.ownerId].filter(Boolean)}});
    if(thread) await ctx.db.patch(thread._id, {data:{...thread.data,hiddenFor:{},lastMessageAt:now,unreadFor:[l.ownerId].filter(Boolean)}});
    const messageId=crypto.randomUUID();
    await ctx.db.insert('domainRecords',{kind:'message',key:messageId,ownerId:u.subject,placeId:l._id,data:{id:messageId,threadId,authorId:u.subject,authorType:'prospect',body:a.message.trim(),createdAt:now}});
    const applicationKey = crypto.randomUUID();
    const id = await ctx.db.insert("domainRecords", {
      kind: "application",
      key: applicationKey,
      ownerId: u.subject,
      placeId: l._id,
      data: {
        threadId,
        name: u.name || "Name unavailable",
        message: a.message.trim(),
        status: "requested",
        createdAt: now,
        updatedAt: now,
        expiresAt: now + 7 * 86400000,
        confirmations: {},
        termsSnapshot: reviewedTerms,
        termsVersion: a.termsVersion,
        termsAcceptedAt: now,
      },
    });
    await applicationEvent(ctx, id, l._id, 'requested', { role: 'applicant' });
    await event(ctx, l._id, u.subject, "application requested");
    await recordPropertyAudit(ctx, {
      actorId: u.subject,
      action: 'takeover_application_requested',
      resourceType: 'lease',
      resourceId: String(l._id),
      source: 'workflow_request',
      metadata: { applicationId: String(id) },
    });
    await notify(
      ctx,
      l.ownerId,
      l._id,
      "A takeover request is ready in Messages.",
      conversationPath(l._id, u.subject, false, id),
    );
    await notify(
      ctx,
      l.landlordUserId,
      l._id,
      "Review a takeover request in Messages.",
      conversationPath(l._id, u.subject, true, id),
    );
    const locale = emailLocale(a.locale);
    const recipients = await workflowContacts(ctx, l, null, locale);
    const seen = new Set<string>();
    for (const { role, contact } of recipients) {
      if (seen.has(contact.email)) continue;
      seen.add(contact.email);
      await queueWorkflowEmail(ctx, {
        idempotencyKey: `takeover-request:${applicationKey}:${role}`,
        userId: contact.userId,
        recipient: contact.email,
        template: 'takeover_request',
        locale: contact.locale,
        templateData: {
          recipientName: contact.name,
          applicantName: u.name || 'Name unavailable',
          listingTitle: l.title,
          city: l.city,
          expiryDate: emailDate(now + 7 * 86400000, contact.locale),
          ctaUrl: `${APP_ORIGIN}${contact.locale === 'pl' ? '/pl' : ''}${conversationPath(l._id, u.subject, role === 'landlord', id)}`,
        },
        relatedId: String(id),
      });
    }
    return id;
  },
});
export const confirmTerms = mutation({
  args: { applicationId: v.id('domainRecords'), termsVersion: v.string() },
  handler: async (ctx, args) => {
    const user = await requireIdentity(ctx);
    const application = await ctx.db.get(args.applicationId);
    if (!application || application.kind !== 'application' || !application.placeId ||
        application.ownerId !== user.subject || application.data.status !== 'requested' || expired(application)) {
      throw new Error('Request unavailable');
    }
    const listing = await lease(ctx, application.placeId);
    if (!publicLeaseAvailability(listing).requestable) throw new Error('Listing is not accepting applications');
    const termsSnapshot = housingTerms(listing);
    if (args.termsVersion !== housingTermsVersion(termsSnapshot))
      throw new Error('The housing terms changed. Review the current listing and try again');
    if (sameHousingTerms(application.data.termsSnapshot, termsSnapshot)) return;
    const now = Date.now();
    await ctx.db.patch(application._id, { data: { ...application.data, termsSnapshot, termsVersion: args.termsVersion, termsAcceptedAt: now, updatedAt: now } });
    await applicationEvent(ctx, application._id, listing._id, 'terms_confirmed', { role: 'applicant' });
  },
});
export const decide = mutation({
  args: {
    applicationId: v.id("domainRecords"),
    decision: v.union(
      v.literal("approved"),
      v.literal("declined"),
      v.literal("withdrawn"),
      v.literal("cancelled"),
    ),
    reason: v.string(),
    locale: v.optional(v.union(v.literal('en'), v.literal('pl'))),
  },
  handler: async (ctx, a) => {
    const u = await requireIdentity(ctx);
    await rememberEmailContact(ctx, u, a.locale);
    await consume(ctx, u, "application-decision", 20);
    const r = await ctx.db.get(a.applicationId);
    if (!r || r.kind !== "application" || !r.placeId)
      throw new Error("Request unavailable");
    const l = await lease(ctx, r.placeId);
    if (a.reason.length > 2000) throw new Error("Reason too long");
    if (a.decision === "withdrawn") {
      if (r.ownerId !== u.subject) throw new Error("Forbidden");
    } else {
      await requireLandlord(ctx, l);
    }
    if (!["requested", "approved"].includes(r.data.status) || expired(r))
      throw new Error("Request is no longer active");
    if (a.decision === "approved" && r.data.status !== "requested")
      throw new Error("Already decided");
    if (a.decision === "declined" && r.data.status !== "requested")
      throw new Error("Use cancellation for an approved request");
    if (a.decision === "cancelled" && r.data.status !== "approved")
      throw new Error("Only approved requests can be cancelled");
    if (a.decision !== "approved" && !a.reason.trim())
      throw new Error("Please explain the decision");
    if (a.decision === "approved") {
      if (!sameHousingTerms(r.data.termsSnapshot, housingTerms(l)))
        throw new Error('Applicant must review the current housing terms before approval');
      if (!validLeaseDates(l.moveInDate, l.leaseEndDate) || leaseHasEnded(l.leaseEndDate)) throw new Error("Update the lease dates before approving a takeover");
      if (l.status === "APPROVED" || l.status === "TRANSFERRED")
        throw new Error("Another request has already been approved");
      if (!['AVAILABLE', 'PENDING_HOLD', 'RESERVED_PENDING'].includes(l.status))
        throw new Error('The listing must be published before approval');
      if (r.ownerId === u.subject || r.ownerId === l.ownerId) throw new Error('You cannot approve your own application');
      await ctx.db.patch(l._id, {
        status: "APPROVED",
        isLocked: false,
        lockedUntil: undefined,
        lockedByUserId: undefined,
        reservedByName: undefined,
        placeState: {
          ...l.placeState,
          status: "reserved",
          workflowManaged: true,
          replacementProspectId: r.ownerId,
        },
      });
      for (const other of await placeRecords(ctx, "application", l._id))
        if (
          other._id !== r._id &&
          other.data.status === "requested" &&
          !expired(other)
        ) {
          await ctx.db.patch(other._id, {
            data: {
              ...other.data,
              status: "declined",
              reason: "Another applicant was approved.",
              updatedAt: Date.now(),
            },
          });
          await applicationEvent(ctx, other._id, l._id, 'declined', { role: 'landlord' });
          await notify(
            ctx,
            other.ownerId,
            l._id,
            "Another applicant was approved. See Messages.",
            conversationPath(l._id, other.ownerId, false, other._id),
          );
        }
    } else if (r.data.status === "approved") {
      await ctx.db.patch(l._id, {
        status: "AVAILABLE",
        isLocked: false,
        placeState: {
          ...l.placeState,
          status: "available_for_takeover",
          replacementProspectId: null,
        },
      });
    }
    await ctx.db.patch(r._id, {
      data: {
        ...r.data,
        status: a.decision,
        reason: a.reason.trim(),
        updatedAt: Date.now(),
        decidedBy: u.subject,
        ...(a.decision === 'approved' ? {
          agreedTermsVersion: housingTermsVersion(housingTerms(l)),
          pricingSnapshot: {
            currency: RELOK8_LAUNCH_PRICING.currency,
            tenantReservationConfirmationGrosze: RELOK8_LAUNCH_PRICING.tenantReservationConfirmationGrosze,
            landlordActiveTenancyMonthlyGrosze: RELOK8_LAUNCH_PRICING.landlordActiveTenancyMonthlyGrosze,
            tenantTrigger: 'after_landlord_approval',
            landlordBillingStarts: 'move_in',
            capturedAt: Date.now(),
          },
        } : {}),
      },
    });
    await applicationEvent(ctx, r._id, l._id, a.decision, { role: a.decision === 'withdrawn' ? 'applicant' : 'landlord' });
    await event(ctx, l._id, u.subject, "application " + a.decision);
    await recordPropertyAudit(ctx, {
      actorId: u.subject,
      action: `takeover_application_${a.decision}`,
      resourceType: 'lease',
      resourceId: String(l._id),
      source: 'workflow_decide',
      metadata: { applicationId: String(r._id), reason: a.reason.trim() },
    });
    for (const who of new Set([r.ownerId, l.ownerId, l.landlordUserId]))
      await notify(
        ctx,
        who,
        l._id,
        "Takeover request updated. See Messages for the decision and next steps.",
        conversationPath(l._id, r.ownerId, who === l.landlordUserId, r._id),
      );
    const recipients = await workflowContacts(ctx, l, r, a.locale);
    const seen = new Set<string>();
    for (const { role, contact } of recipients) {
      if (seen.has(contact.email)) continue;
      seen.add(contact.email);
      await queueWorkflowEmail(ctx, {
        idempotencyKey: `takeover-decision:${r.key}:${a.decision}:${role}`,
        userId: contact.userId,
        recipient: contact.email,
        template: a.decision === 'approved' ? 'takeover_approved' : 'takeover_declined',
        locale: contact.locale,
        templateData: {
          recipientName: contact.name,
          listingTitle: l.title,
          city: l.city,
          decisionNote: a.reason.trim(),
          ctaUrl: `${APP_ORIGIN}${contact.locale === 'pl' ? '/pl' : ''}${conversationPath(l._id, r.ownerId, role === 'landlord', r._id)}`,
        },
        relatedId: String(r._id),
      });
    }
    if (a.decision === 'approved' || r.data.status === 'approved') {
      await syncLegacyLeaseToPropertyV2(ctx, l._id, {
        actorId: u.subject,
        action: `takeover_${a.decision}`,
        source: 'workflow_decide',
      });
    }
  },
});
export const confirm = mutation({
  args: {
    applicationId: v.id("domainRecords"),
    step: v.union(
      v.literal("documents"),
      v.literal("deposit"),
      v.literal("keys"),
    ),
    confirmed: v.boolean(),
    locale: v.optional(v.union(v.literal('en'), v.literal('pl'))),
  },
  handler: async (ctx, a) => {
    const u = await requireIdentity(ctx);
    await rememberEmailContact(ctx, u, a.locale);
    const r = await ctx.db.get(a.applicationId);
    if (
      !r ||
      r.kind !== "application" ||
      !r.placeId ||
      r.data.status !== "approved"
    )
      throw new Error("An approved request is required");
    const l = await lease(ctx, r.placeId);
    const role =
      r.ownerId === u.subject
        ? "applicant"
        : isLandlord(l, u)
          ? "landlord"
          : l.ownerId === u.subject
            ? "tenant"
            : null;
    if (!role) throw new Error("Forbidden");
    if (l.status !== 'APPROVED' || l.placeState?.replacementProspectId !== r.ownerId)
      throw new Error('An active approval for this applicant is required');
    if (a.confirmed && leaseHasEnded(l.leaseEndDate)) throw new Error('The lease has ended. Cancel the approval to update the dates.');
    const now = Date.now();
    const confirmations = { ...r.data.confirmations };
    if (confirmations[a.step]?.[role]?.confirmed === a.confirmed) return;
    const sequence = ["documents", "deposit", "keys"];
    const complete = (s: string) =>
      ["tenant", "landlord", "applicant"].every(
        (role) => confirmations[s]?.[role]?.confirmed,
      );
    if (
      a.confirmed &&
      sequence.slice(0, sequence.indexOf(a.step)).some((s) => !complete(s))
    )
      throw new Error(
        "All three participants must confirm the previous step first",
      );
    if (
      !a.confirmed &&
      sequence
        .slice(sequence.indexOf(a.step) + 1)
        .some((s) =>
          Object.values(confirmations[s] || {}).some((v: any) => v.confirmed),
        )
    )
      throw new Error("Correct later confirmations first");
    confirmations[a.step] = {
      ...confirmations[a.step],
      [role]: { confirmed: a.confirmed, at: now, actor: u.subject },
    };
    const completed = sequence.every(complete);
    await ctx.db.patch(r._id, {
      data: {
        ...r.data,
        confirmations,
        status: completed ? "completed" : "approved",
        updatedAt: now,
      },
    });
    await applicationEvent(ctx, r._id, l._id, 'confirmation_updated', { role, step: a.step, confirmed: a.confirmed });
    if (completed) await applicationEvent(ctx, r._id, l._id, 'completed');
    if (completed) {
      // The incoming tenant must finish their own handover first.
      if (await tenantHome(ctx, r.ownerId)) {
        throw new Error('The incoming tenant already has a home. They must finish their previous handover before this one can be completed.');
      }
      await ctx.db.patch(l._id, {
        status: "TRANSFERRED",
        placeState: { ...l.placeState, status: "handed_over" },
      });
      await syncLegacyLeaseToPropertyV2(ctx, l._id, {
        actorId: u.subject,
        action: 'tenancy_transferred',
        source: 'workflow_confirm',
        incomingTenantUserId: r.ownerId,
      });
    }
    await event(
      ctx,
      l._id,
      u.subject,
      "participant reported " + a.step + " " + a.confirmed,
    );
    await recordPropertyAudit(ctx, {
      actorId: u.subject,
      action: 'handover_confirmation_updated',
      resourceType: 'lease',
      resourceId: String(l._id),
      source: 'workflow_confirm',
      metadata: { applicationId: String(r._id), step: a.step, confirmed: a.confirmed, completed },
    });
    for (const who of new Set([r.ownerId, l.ownerId, l.landlordUserId]))
      await notify(
        ctx,
        who,
        l._id,
        completed
          ? "All participants reported handover complete."
          : "A participant updated handover confirmations in Messages.",
        conversationPath(l._id, r.ownerId, who === l.landlordUserId, r._id),
      );
    const recipients = await workflowContacts(ctx, l, r, a.locale);
    const seen = new Set<string>();
    for (const { role: recipientRole, contact } of recipients) {
      if (!completed && contact.email === u.email?.trim().toLowerCase()) continue;
      if (seen.has(contact.email)) continue;
      seen.add(contact.email);
      const stepLabel = contact.locale === 'pl'
        ? ({ documents: 'dokumenty', deposit: 'ustalenia kaucji', keys: 'klucze' } as const)[a.step]
        : ({ documents: 'documents', deposit: 'deposit arrangement', keys: 'keys' } as const)[a.step];
      await queueWorkflowEmail(ctx, {
        idempotencyKey: completed
          ? `handover-complete:${r.key}:${recipientRole}`
          : `handover-step:${r.key}:${a.step}:${role}:${a.confirmed}:${now}:${recipientRole}`,
        userId: contact.userId,
        recipient: contact.email,
        template: completed ? 'handover_complete' : 'handover_action',
        locale: contact.locale,
        templateData: {
          recipientName: contact.name,
          actorName: u.name || 'Relok8 member',
          listingTitle: l.title,
          city: l.city,
          stepLabel,
          ctaUrl: `${APP_ORIGIN}${contact.locale === 'pl' ? '/pl' : ''}${conversationPath(l._id, r.ownerId, recipientRole === 'landlord', r._id)}`,
        },
        relatedId: String(r._id),
      });
    }
  },
});
export const publication = mutation({
  args: { listingId: v.string(), published: v.boolean() },
  handler: async (ctx, a) => {
    const l = await lease(ctx, a.listingId);
    const u = await requireOwner(ctx, l);
    if (!["AVAILABLE", "PAUSED"].includes(l.status))
      throw new Error(
        "Resolve the active handover before changing publication",
      );
    if (a.published && (!validLeaseDates(l.moveInDate, l.leaseEndDate) || leaseHasEnded(l.leaseEndDate))) throw new Error("Update the lease dates before publishing");
    await ctx.db.patch(l._id, { status: a.published ? "AVAILABLE" : "PAUSED" });
    await syncLegacyLeaseToPropertyV2(ctx, l._id, {
      actorId: u.subject,
      action: a.published ? 'listing_published' : 'listing_paused',
      source: 'workflow_publication',
    });
    await event(
      ctx,
      l._id,
      u.subject,
      a.published ? "listing published" : "listing paused",
    );
    await recordPropertyAudit(ctx, {
      actorId: u.subject,
      action: a.published ? 'listing_published' : 'listing_paused',
      resourceType: 'lease',
      resourceId: String(l._id),
      source: 'workflow_publication',
    });
  },
});
export const permission = mutation({
  args: { listingId: v.string(), approved: v.boolean() },
  handler: async (ctx, a) => {
    const l = await lease(ctx, a.listingId);
    const u = await requireLandlord(ctx, l);
    if (l.status === 'TRANSFERRED') throw new Error('This handover is complete');
    await ctx.db.patch(l._id, {
      placeState: {
        ...l.placeState,
        advertisingPermission: a.approved,
        permissionAt: Date.now(),
        permissionBy: u.subject,
      },
    });
    await syncLegacyLeaseToPropertyV2(ctx, l._id, {
      actorId: u.subject,
      action: a.approved ? 'advertising_permission_granted' : 'advertising_permission_revoked',
      source: 'workflow_permission',
    });
    await event(ctx, l._id, u.subject, "advertising permission " + a.approved);
    await recordPropertyAudit(ctx, {
      actorId: u.subject,
      action: a.approved ? 'advertising_permission_granted' : 'advertising_permission_revoked',
      resourceType: 'lease',
      resourceId: String(l._id),
      source: 'workflow_permission',
    });
    await notify(
      ctx,
      l.ownerId,
      l._id,
      "The landlord updated permission to advertise.",
    );
  },
});
export const report = mutation({
  args: { listingId: v.string(), reason: v.string() },
  handler: async (ctx, a) => {
    const u = await requireIdentity(ctx);
    await consume(ctx, u, "report", 5);
    await lease(ctx, a.listingId);
    if (a.reason.trim().length < 10 || a.reason.length > 3000)
      throw new Error("Describe the problem in 10–3000 characters");
    return ctx.db.insert("domainRecords", {
      kind: "report",
      key: crypto.randomUUID(),
      ownerId: u.subject,
      placeId: a.listingId,
      data: {
        reason: a.reason.trim(),
        status: "received",
        createdAt: Date.now(),
      },
    });
  },
});
export const myReports = query({
  args: {},
  handler: async (ctx) => {
    const u = await requireIdentity(ctx);
    return (await ctx.db
      .query("domainRecords")
      .withIndex("by_owner", (q) => q.eq("kind", "report").eq("ownerId", u.subject))
      .collect())
      .map((r: any) => ({ id: r._id, listingId: r.placeId, ...r.data }));
  },
});
export const reviewReports = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return ctx.db
      .query("domainRecords")
      .withIndex("by_kind", (q) => q.eq("kind", "report"))
      .collect();
  },
});
export const resolveReport = mutation({
  args: { id: v.id("domainRecords"), resolution: v.string() },
  handler: async (ctx, a) => {
    const u = await requireAdmin(ctx);
    const r = await ctx.db.get(a.id);
    if (
      !r ||
      r.kind !== "report" ||
      !a.resolution.trim() ||
      a.resolution.length > 3000
    )
      throw new Error("Invalid report resolution");
    await ctx.db.patch(r._id, {
      data: {
        ...r.data,
        status: "reviewed",
        resolution: a.resolution,
        reviewedAt: Date.now(),
        reviewedBy: u.subject,
      },
    });
  },
});

export const invitationPreviewVerified = action({
  args: { token: v.string() },
  handler: async (ctx, args): Promise<any> => {
    const identity = await requireIdentity(ctx);
    await ctx.runMutation(internal.domain.quota, { operation: 'landlord-invitation-preview', limit: 20 });
    const result = await lookupClerkContact(identity.subject, process.env.CLERK_SECRET_KEY);
    if (!result.ok) return { error: 'Sign in with the intended verified email.' };
    return ctx.runQuery((internal as any).workflow.invitationPreviewInternal, {
      token: args.token,
      subject: identity.subject,
      email: result.contact.email,
    });
  },
});

export const invitationPreviewInternal = internalQuery({
  args: { token: v.string(), subject: v.string(), email: v.string() },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    if (identity.subject !== args.subject) throw new Error('Forbidden');
    const invitation = await findInvitation(ctx, args.token);
    if (
      !invitation ||
      invitation.data.role !== 'landlord' ||
      invitation.data.revokedAt ||
      invitation.data.acceptedAt ||
      typeof invitation.data.createdAt !== 'number' ||
      Date.now() - invitation.data.createdAt > 7 * 86400000 ||
      typeof invitation.data.email !== 'string' ||
      invitation.data.email.toLowerCase() !== args.email.toLowerCase()
    ) return { error: 'This invitation is unavailable, expired or addressed to another account.' };

    const listing = await lease(ctx, invitation.placeId!);
    if (
      invitation.ownerId !== listing.ownerId ||
      identity.subject === listing.ownerId ||
      (listing.landlordUserId && listing.landlordUserId !== identity.subject)
    ) return { error: 'This invitation is unavailable or requires review.' };

    return { title: listing.title, address: listing.address, city: listing.city, role: invitation.data.role };
  },
});
