import { normalizeVerifiedEmail } from './clerkIdentity';
import type { MutationCtx } from '../_generated/server';
import type { EmailLocale } from '../../src/emails/templates';

export type EmailContact = {
  userId: string;
  email: string;
  name: string;
  locale: EmailLocale;
};

export function emailLocale(value: unknown): EmailLocale {
  return value === 'pl' ? 'pl' : 'en';
}

export async function rememberEmailContact(
  ctx: MutationCtx,
  identity: { subject: string; email?: string; emailVerified?: boolean; name?: string },
  localeValue?: unknown,
  preferredName?: unknown,
): Promise<EmailContact | null> {
  const email = normalizeVerifiedEmail(identity.email, identity.emailVerified);
  if (!email) return null;
  const locale = emailLocale(localeValue);
  const existing = await ctx.db
    .query('profiles')
    .withIndex('by_userId', (q) => q.eq('userId', identity.subject))
    .first();
  const suppliedName = typeof preferredName === 'string' ? preferredName.trim() : '';
  if (existing?.accountStatus === 'deleted') return null;
  const name = existing?.fullName?.trim() && existing.fullName !== 'Relok8 member' ? existing.fullName.trim() : suppliedName || identity.name?.trim() || 'Relok8 member';
  if (existing) {
    await ctx.db.patch(existing._id, { email, fullName: name, locale, dualWorkspaceTestAccount: email === 'judymissi@gmail.com' });
  } else {
    await ctx.db.insert('profiles', {
      userId: identity.subject,
      fullName: name,
      email,
      dualWorkspaceTestAccount: email === 'judymissi@gmail.com',
      locale,
      isVerified: false,
      role: 'member',
      accountStatus: 'active',
      identityUpdatedAt: Date.now(),
      createdAt: Date.now(),
    });
  }
  return { userId: identity.subject, email, name, locale };
}

export async function getEmailContact(ctx: MutationCtx, userId?: string): Promise<EmailContact | null> {
  if (!userId) return null;
  const profile = await ctx.db
    .query('profiles')
    .withIndex('by_userId', (q) => q.eq('userId', userId))
    .first();
  if (!profile?.email || profile.accountStatus === 'deleted') return null;
  return {
    userId,
    email: profile.email.trim().toLowerCase(),
    name: profile.fullName?.trim() || 'Relok8 member',
    locale: emailLocale(profile.locale),
  };
}
