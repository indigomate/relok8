import { unreadEmailPrefix } from './lib/conversations';
import { homeTenantId } from './lib/tenantHome';
import { internalAction, internalMutation, internalQuery } from './_generated/server';
import { internal } from './_generated/api';
import { v } from 'convex/values';
import { findInvitation } from './lib/invitations';
import {
  renderRelok8Email,
  type EmailLocale,
  type EmailTemplateData,
  type EmailTemplateKind,
  type RenderedEmail,
} from '../src/emails/templates';
import { createEmailPreferenceToken } from './lib/emailPreferenceTokens';
import { appOrigin, convexSiteOrigin } from './lib/appUrl';
import { applicationNextAction, applicationReminderAt } from './lib/applicationTimeline';
import { housingTerms, sameHousingTerms } from './lib/listingTerms';
import { publicLeaseAvailability } from '../src/utils/leaseTiming';

const MAX_ATTEMPTS = 3;
const RETRY_DELAYS_MS = [60_000, 5 * 60_000] as const;

const emailTemplate = v.union(
  v.literal('account_verification'),
  v.literal('sign_in_code'),
  v.literal('password_reset'),
  v.literal('welcome'),
  v.literal('listing_nudge'),
  v.literal('landlord_email_reminder'),
  v.literal('landlord_invitation'),
  v.literal('tenant_invitation'),
  v.literal('takeover_request'),
  v.literal('takeover_approved'),
  v.literal('takeover_declined'),
  v.literal('handover_action'),
  v.literal('handover_complete'),
  v.literal('unread_message'),
  v.literal('listing_published'),
  v.literal('listing_expiry'),
  v.literal('workflow_reminder'),
  v.literal('support_received'),
  v.literal('weekly_digest'),
);

const categoryByTemplate: Record<EmailTemplateKind, RenderedEmail['category']> = {
  account_verification: 'security',
  sign_in_code: 'security',
  password_reset: 'security',
  welcome: 'product',
  listing_nudge: 'marketing',
  landlord_email_reminder: 'transactional',
  landlord_invitation: 'transactional',
  tenant_invitation: 'transactional',
  takeover_request: 'transactional',
  takeover_approved: 'transactional',
  takeover_declined: 'transactional',
  handover_action: 'transactional',
  handover_complete: 'transactional',
  unread_message: 'product',
  listing_published: 'product',
  listing_expiry: 'product',
  workflow_reminder: 'product',
  support_received: 'transactional',
  weekly_digest: 'marketing',
};

function normalizeEmail(value: string): string {
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Invalid email recipient');
  }
  return email;
}

function cleanIdempotencyKey(value: string): string {
  const key = value.trim();
  if (!key || key.length > 256 || !/^[A-Za-z0-9:_./-]+$/.test(key)) {
    throw new Error('Invalid email idempotency key');
  }
  return key;
}

function cleanTemplateData(value: unknown): EmailTemplateData {
  if (value === undefined || value === null) return {};
  if (typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid email template data');
  const serialized = JSON.stringify(value);
  if (serialized.length > 20_000) throw new Error('Email template data is too large');
  return JSON.parse(serialized) as EmailTemplateData;
}

type QueueEmailArgs = {
  idempotencyKey: string;
  userId?: string;
  recipient: string;
  template: EmailTemplateKind;
  locale: EmailLocale;
  templateData?: unknown;
  relatedId?: string;
  scheduleDelivery?: boolean;
};

export async function queueEmailDelivery(ctx: any, args: QueueEmailArgs) {
  const idempotencyKey = cleanIdempotencyKey(args.idempotencyKey);
  const existing = await ctx.db
    .query('emailDeliveries')
    .withIndex('by_idempotency', (q: any) => q.eq('idempotencyKey', idempotencyKey))
    .unique();
  if (existing) return { deliveryId: existing._id, created: false };

  const now = Date.now();
  const deliveryId = await ctx.db.insert('emailDeliveries', {
    idempotencyKey,
    userId: args.userId,
    recipient: normalizeEmail(args.recipient),
    template: args.template,
    locale: args.locale,
    category: categoryByTemplate[args.template],
    templateData: cleanTemplateData(args.templateData),
    relatedId: args.relatedId?.slice(0, 500),
    status: 'queued',
    attempts: 0,
    createdAt: now,
    updatedAt: now,
  });
  if (args.scheduleDelivery !== false) {
    await ctx.scheduler.runAfter(0, internal.emails.deliver, { deliveryId });
  }
  return { deliveryId, created: true };
}

export const queue = internalMutation({
  args: {
    idempotencyKey: v.string(),
    userId: v.optional(v.string()),
    recipient: v.string(),
    template: emailTemplate,
    locale: v.union(v.literal('en'), v.literal('pl')),
    templateData: v.optional(v.any()),
    relatedId: v.optional(v.string()),
    scheduleDelivery: v.optional(v.boolean()),
  },
  handler: queueEmailDelivery,
});

export const getDeliveryContext = internalQuery({
  args: { deliveryId: v.id('emailDeliveries') },
  handler: async (ctx, args) => ctx.db.get(args.deliveryId),
});

export const markSending = internalMutation({
  args: { deliveryId: v.id('emailDeliveries') },
  handler: async (ctx, args) => {
    const delivery = await ctx.db.get(args.deliveryId);
    if (!delivery || ['sent', 'delivered', 'bounced', 'complained', 'suppressed'].includes(delivery.status)) return null;
    // Revalidate the conversation at send time, not only when the email is queued.
    if (delivery.template === 'unread_message') {
      const key = delivery.relatedId;
      const thread = key ? await ctx.db.query('domainRecords').withIndex('by_key', q => q.eq('kind', 'thread').eq('key', key)).unique()
        || await ctx.db.query('domainRecords').withIndex('by_key', q => q.eq('kind', 'room-thread').eq('key', key)).unique() : null;
      const leaseId = thread?.placeId ? ctx.db.normalizeId('leases', thread.placeId) : null;
      const lease = leaseId ? await ctx.db.get(leaseId) : null;
      const direct = thread?.kind === 'room-thread';
      const tenantId = direct && lease ? await homeTenantId(ctx, lease) : undefined;
      const valid = !!thread && !!lease && !!delivery.userId &&
        (direct
          ? delivery.idempotencyKey.startsWith(unreadEmailPrefix(thread)) && !!tenantId && thread.data.roomTenantId === tenantId && thread.data.roomLandlordId === lease.landlordUserId &&
            !!lease.landlordUserId && [tenantId, lease.landlordUserId].includes(delivery.userId)
          : [thread.ownerId, lease.ownerId].includes(delivery.userId)) &&
        Array.isArray(thread.data.unreadFor) && thread.data.unreadFor.includes(delivery.userId);
      if (!valid) {
        await ctx.db.patch(delivery._id, { status: 'suppressed', templateData: undefined, errorCode: 'conversation_unavailable', updatedAt: Date.now() });
        return null;
      }
    }
    if (delivery.template === 'workflow_reminder') {
      const applicationId = delivery.relatedId ? ctx.db.normalizeId('domainRecords', delivery.relatedId) : null;
      const application = applicationId ? await ctx.db.get(applicationId) : null;
      const leaseId = application?.placeId ? ctx.db.normalizeId('leases', application.placeId) : null;
      const listing = leaseId ? await ctx.db.get(leaseId) : null;
      const data = delivery.templateData as { actionKey?: string; participantRole?: 'applicant' | 'tenant' | 'landlord' } | undefined;
      const role = data?.participantRole;
      const currentRecipient = role === 'applicant' ? application?.ownerId
        : role === 'tenant' ? listing?.ownerId : role === 'landlord' ? listing?.landlordUserId : undefined;
      const active = application && listing && ['requested', 'approved'].includes(application.data.status) &&
        (application.data.status !== 'requested' || application.data.expiresAt > Date.now());
      const action = active && role ? applicationNextAction(application.data, role, !!listing.landlordUserId,
        publicLeaseAvailability(listing).requestable,
        !sameHousingTerms(application.data.termsSnapshot, housingTerms(listing))) : undefined;
      const reminderAt = action && active ? applicationReminderAt(application.data, action) : undefined;
      if (!active || !role || currentRecipient !== delivery.userId || action !== data?.actionKey ||
          reminderAt === undefined || reminderAt > Date.now()) {
        await ctx.db.patch(delivery._id, { status: 'suppressed', templateData: undefined,
          errorCode: 'workflow_action_changed', updatedAt: Date.now() });
        return null;
      }
    }
    if (delivery.template === 'landlord_invitation') {
      const data = delivery.templateData as { ctaUrl?: string } | undefined;
      const token = data?.ctaUrl?.match(/[?&]invite=([a-f0-9]{64})(?:&|$)/)?.[1];
      const invitation = token ? await findInvitation(ctx, token) : null;
      const placeId = invitation?.placeId ? ctx.db.normalizeId('leases', invitation.placeId) : null;
      const place = placeId ? await ctx.db.get(placeId) : null;
      const unavailable = !invitation ||
        invitation.data.role !== 'landlord' ||
        invitation.data.acceptedAt ||
        invitation.data.revokedAt ||
        typeof invitation.data.createdAt !== 'number' ||
        Date.now() - invitation.data.createdAt >= 7 * 86400000 ||
        typeof invitation.data.email !== 'string' ||
        !place ||
        place.ownerId !== invitation.ownerId ||
        place.landlordUserId ||
        invitation.data.email.toLowerCase() !== delivery.recipient ||
        delivery.attempts >= MAX_ATTEMPTS;
      if (unavailable) {
        await ctx.db.patch(delivery._id, {
          status: 'suppressed',
          templateData: undefined,
          errorCode: 'invitation_unavailable',
          updatedAt: Date.now(),
        });
        return null;
      }
    }
    if (delivery.template === 'tenant_invitation') {
      const id = delivery.relatedId ? ctx.db.normalizeId('nativeTenancyInvitations', delivery.relatedId) : null;
      const invitation = id ? await ctx.db.get(id) : null;
      const property = invitation ? await ctx.db.get(invitation.propertyId) : null;
      if (!invitation || invitation.status !== 'pending' || invitation.expiresAt <= Date.now() || invitation.tenantEmail !== delivery.recipient || property?.status !== 'active') {
        await ctx.db.patch(delivery._id, { status: 'suppressed', templateData: undefined, errorCode: 'invitation_unavailable', updatedAt: Date.now() });
        return null;
      }
    }
    if (delivery.attempts >= MAX_ATTEMPTS) return null;
    const attempts = delivery.attempts + 1;
    await ctx.db.patch(delivery._id, { status: 'sending', attempts, updatedAt: Date.now() });
    return { ...delivery, attempts };
  },
});

export const markSent = internalMutation({
  args: { deliveryId: v.id('emailDeliveries'), providerMessageId: v.string() },
  handler: async (ctx, args) => {
    const delivery = await ctx.db.get(args.deliveryId);
    if (!delivery) return;
    const now = Date.now();
    await ctx.db.patch(delivery._id, {
      status: 'sent',
      providerMessageId: args.providerMessageId.slice(0, 500),
      templateData: undefined,
      errorCode: undefined,
      errorMessage: undefined,
      sentAt: now,
      updatedAt: now,
    });
  },
});

export const markFailed = internalMutation({
  args: {
    deliveryId: v.id('emailDeliveries'),
    errorCode: v.string(),
    errorMessage: v.string(),
    attempts: v.number(),
  },
  handler: async (ctx, args) => {
    const delivery = await ctx.db.get(args.deliveryId);
    if (!delivery || ['sent', 'delivered', 'suppressed'].includes(delivery.status)) return;
    const shouldRetry = args.attempts < MAX_ATTEMPTS;
    await ctx.db.patch(delivery._id, {
      status: shouldRetry ? 'queued' : 'failed',
      ...(!shouldRetry && delivery.template === 'landlord_invitation' ? { templateData: undefined } : {}),
      errorCode: args.errorCode.slice(0, 100),
      errorMessage: args.errorMessage.slice(0, 500),
      updatedAt: Date.now(),
    });
    if (shouldRetry) {
      const delay = RETRY_DELAYS_MS[Math.min(args.attempts - 1, RETRY_DELAYS_MS.length - 1)];
      await ctx.scheduler.runAfter(delay, internal.emails.deliver, { deliveryId: args.deliveryId });
    }
  },
});

export const markSuppressed = internalMutation({
  args: { deliveryId: v.id('emailDeliveries'), errorCode: v.string() },
  handler: async (ctx, args) => {
    const delivery = await ctx.db.get(args.deliveryId);
    if (!delivery || ['sent', 'delivered', 'bounced', 'complained'].includes(delivery.status)) return;
    await ctx.db.patch(delivery._id, {
      status: 'suppressed',
      errorCode: args.errorCode.slice(0, 100),
      errorMessage: args.errorCode === 'marketing_opt_out'
        ? 'Marketing delivery skipped because the recipient has not consented or has unsubscribed.'
        : 'Delivery skipped because the address is suppressed.',
      templateData: undefined,
      updatedAt: Date.now(),
    });
  },
});

export const deliver = internalAction({
  args: { deliveryId: v.id('emailDeliveries') },
  handler: async (ctx, args) => {
    const delivery = await ctx.runMutation(internal.emails.markSending, args);
    if (!delivery) return { sent: false, skipped: true };

    try {
      const policy = await ctx.runQuery((internal as any).emailPreferences.getDeliveryPolicy, {
        userId: delivery.userId,
        recipient: delivery.recipient,
      });
      if (delivery.template === 'unread_message' && !policy.unreadMessagesAllowed) {
        await ctx.runMutation(internal.emails.markSuppressed, { deliveryId: args.deliveryId, errorCode: 'message_opt_out' });
        return { sent: false, skipped: true };
      }
      if (delivery.template === 'workflow_reminder' && !policy.workflowRemindersAllowed) {
        await ctx.runMutation(internal.emails.markSuppressed, { deliveryId: args.deliveryId, errorCode: 'workflow_reminder_opt_out' });
        return { sent: false, skipped: true };
      }
      if (policy.suppressed || (delivery.category === 'marketing' && !policy.marketingAllowed)) {
        await ctx.runMutation(internal.emails.markSuppressed, {
          deliveryId: args.deliveryId,
          errorCode: policy.suppressed ? 'recipient_suppressed' : 'marketing_opt_out',
        });
        return { sent: false, skipped: true };
      }
      const apiKey = process.env.RESEND_API_KEY;
      const from = process.env.RESEND_FROM_EMAIL;
      if (!apiKey || !from) throw new Error('email_not_configured');

      let templateData = cleanTemplateData(delivery.templateData);
      let listHeaders: Record<string, string> | undefined;
      if (delivery.userId && policy.preferenceLinkAllowed) {
        const token = await createEmailPreferenceToken({
          userId: delivery.userId,
          email: delivery.recipient,
          expiresAt: Date.now() + 180 * 86_400_000,
        });
        const appPrefix = delivery.locale === 'pl' ? '/pl' : '';
        const preferencesUrl = `${appOrigin()}${appPrefix}/email-preferences?token=${encodeURIComponent(token)}`;
        const siteUrl = convexSiteOrigin();
        const unsubscribeUrl = `${siteUrl}/email/unsubscribe?token=${encodeURIComponent(token)}`;
        templateData = { ...templateData, preferencesUrl, unsubscribeUrl };
        if (delivery.category === 'marketing') {
          listHeaders = {
            'List-Unsubscribe': `<${unsubscribeUrl}>, <mailto:support@relok8.online?subject=unsubscribe>`,
            'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
          };
        }
      }

      const rendered = renderRelok8Email(
        delivery.template as EmailTemplateKind,
        delivery.locale as EmailLocale,
        templateData,
      );
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': delivery.idempotencyKey,
        },
        body: JSON.stringify({
          from,
          to: [delivery.recipient],
          reply_to: 'support@relok8.online',
          subject: rendered.subject,
          html: rendered.html,
          text: rendered.text,
          ...(listHeaders ? { headers: listHeaders } : {}),
          tags: [
            { name: 'template', value: delivery.template },
            { name: 'category', value: rendered.category },
          ],
        }),
      });
      const result = (await response.json().catch(() => ({}))) as { id?: string };
      if (!response.ok || !result.id) throw new Error(`resend_${response.status}`);

      await ctx.runMutation(internal.emails.markSent, {
        deliveryId: args.deliveryId,
        providerMessageId: result.id,
      });
      return { sent: true, providerMessageId: result.id };
    } catch (error) {
      const code = error instanceof Error && /^resend_\d+$/.test(error.message)
        ? error.message
        : error instanceof Error && error.message === 'email_not_configured'
          ? 'email_not_configured'
          : 'email_delivery_failed';
      await ctx.runMutation(internal.emails.markFailed, {
        deliveryId: args.deliveryId,
        attempts: delivery.attempts,
        errorCode: code,
        errorMessage: code === 'email_not_configured'
          ? 'Email delivery is not configured.'
          : 'Email provider rejected or could not accept the message.',
      });
      return { sent: false, skipped: false };
    }
  },
});
