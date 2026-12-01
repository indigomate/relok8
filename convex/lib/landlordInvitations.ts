import { queueEmailDelivery } from '../emails';
import { appOrigin } from './appUrl';
import { invitationKey } from './invitations';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeLandlordEmail(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Enter a valid landlord email address');
  const email = value.trim().toLowerCase();
  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    throw new Error('Enter a valid landlord email address');
  }
  return email;
}

export async function createLandlordInvitation(ctx: any, args: {
  lease: any;
  ownerId: string;
  ownerName?: string;
  email: string;
  locale?: unknown;
  scheduleDelivery?: boolean;
}) {
  if (args.lease.ownerId !== args.ownerId) throw new Error('Forbidden');
  if (args.lease.landlordUserId) throw new Error('Landlord reassignment requires review');

  const recipient = normalizeLandlordEmail(args.email);
  const locale = args.locale === 'pl' ? 'pl' : 'en';
  const now = Date.now();

  // A newly issued invitation replaces older pending invitations for this property.
  // This prevents an outdated address from accepting after the owner corrects a typo.
  const invitations = await ctx.db
    .query('domainRecords')
    .withIndex('by_place', (query: any) => query.eq('kind', 'invitation').eq('placeId', args.lease._id))
    .collect();
  for (const invitation of invitations) {
    if (
      invitation.placeId === args.lease._id &&
      invitation.ownerId === args.ownerId &&
      !invitation.data?.acceptedAt &&
      !invitation.data?.revokedAt
    ) {
      await ctx.db.patch(invitation._id, {
        data: { ...invitation.data, revokedAt: now, status: 'revoked' },
      });
    }
  }

  const token = Array.from(
    crypto.getRandomValues(new Uint8Array(32)),
    (byte) => byte.toString(16).padStart(2, '0'),
  ).join('');
  const key = await invitationKey(token);
  const expiresAt = now + 7 * 86_400_000;

  await ctx.db.insert('domainRecords', {
    kind: 'invitation',
    key,
    ownerId: args.ownerId,
    placeId: args.lease._id,
    data: {
      id: key,
      placeId: args.lease._id,
      role: 'landlord',
      email: recipient,
      createdAt: now,
      status: 'pending',
    },
  });
  await ctx.db.patch(args.lease._id, {
    landlordContactEmail: recipient,
    landlordEmailPending: false,
  });

  const expiryDate = new Intl.DateTimeFormat(locale === 'pl' ? 'pl-PL' : 'en-GB', {
    dateStyle: 'long',
    timeZone: 'Europe/Warsaw',
  }).format(new Date(expiresAt));
  const localePrefix = locale === 'pl' ? '/pl' : '';
  await queueEmailDelivery(ctx, {
    idempotencyKey: `landlord-invitation:${key}`,
    userId: args.ownerId,
    recipient,
    template: 'landlord_invitation',
    locale,
    templateData: {
      actorName: args.ownerName || (locale === 'pl' ? 'Użytkownik Relok8' : 'A Relok8 member'),
      listingTitle: args.lease.title,
      city: args.lease.city,
      expiryDate,
      ctaUrl: `${appOrigin()}${localePrefix}/landlord?invite=${token}`,
    },
    relatedId: String(args.lease._id),
    scheduleDelivery: args.scheduleDelivery !== false && !recipient.endsWith('.test'),
  });

  return { token, expiresAt, recipient };
}
