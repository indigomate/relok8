import { parseClerkContact } from './clerkIdentity';

export type ClerkLifecycleEvent = 'user.created' | 'user.updated' | 'user.deleted';

export type ClerkLifecycleUser = {
  subject: string;
  verifiedEmail?: string;
  fullName?: string;
  avatarUrl?: string;
};

function optionalName(first: unknown, last: unknown): string | undefined {
  const name = [first, last]
    .filter((value): value is string => typeof value === 'string')
    .map((value) => value.trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ');
  return name && name.length <= 150 ? name : undefined;
}

function optionalAvatar(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > 2000) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function parseClerkLifecycleUser(payload: unknown): ClerkLifecycleUser | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const user = payload as Record<string, unknown>;
  if (typeof user.id !== 'string' || !user.id.trim() || user.id.length > 200) return null;
  const subject = user.id.trim();
  const verified = parseClerkContact(subject, payload);
  return {
    subject,
    ...(verified ? { verifiedEmail: verified.email } : {}),
    ...(optionalName(user.first_name, user.last_name) ? { fullName: optionalName(user.first_name, user.last_name) } : {}),
    ...(optionalAvatar(user.image_url) ? { avatarUrl: optionalAvatar(user.image_url) } : {}),
  };
}
