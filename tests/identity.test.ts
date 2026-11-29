import { describe, it, expect, vi } from 'vitest';
import { lookupClerkContact, parseClerkContact, normalizeVerifiedEmail } from '../convex/lib/clerkIdentity';
import { parseClerkLifecycleUser } from '../convex/lib/clerkWebhook';
import { verifySvixSignature } from '../convex/lib/svixSignature';
const subject = 'user_test';
const payload = { id: subject, primary_email_address_id: 'primary', email_addresses: [{ id: 'primary', email_address: ' Test@example.test ', verification: { status: 'verified' } }] };
describe('Clerk contact verification', () => {
  it('normalizes verified primary contact', () => expect(parseClerkContact(subject, payload)).toEqual({ subject, email: 'test@example.test', emailVerified: true }));
  it('rejects mismatched user', () => expect(parseClerkContact('other', payload)).toBeNull());
  it('rejects missing primary', () => expect(parseClerkContact(subject, { ...payload, primary_email_address_id: 'missing' })).toBeNull());
  it('rejects unverified primary', () => expect(parseClerkContact(subject, { ...payload, email_addresses: [{ ...payload.email_addresses[0], verification: { status: 'unverified' } }] })).toBeNull());
  it('rejects malformed payloads', () => { for (const value of [null, {}, [], 'text']) expect(parseClerkContact(subject, value)).toBeNull(); });
  it('requires boolean verification', () => expect(normalizeVerifiedEmail('test@example.test', 'true')).toBeNull());
  it('rejects invalid email', () => expect(normalizeVerifiedEmail('not-an-email', true)).toBeNull());
  it('does not request without key', async () => { const request = vi.fn<typeof fetch>(); expect(await lookupClerkContact(subject, undefined, request)).toEqual({ ok: false, reason: 'missing_clerk_key' }); expect(request).not.toHaveBeenCalled(); });
  it('fails closed on API error', async () => { const request = vi.fn<typeof fetch>().mockResolvedValue(new Response('', { status: 403 })); expect(await lookupClerkContact(subject, 'test-key', request)).toEqual({ ok: false, reason: 'clerk_api_error' }); });
  it('fails closed on network error', async () => { const request = vi.fn<typeof fetch>().mockRejectedValue(new Error('network')); expect(await lookupClerkContact(subject, 'test-key', request)).toEqual({ ok: false, reason: 'clerk_api_error' }); });
  it('returns verified contact on success', async () => { const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json(payload)); expect(await lookupClerkContact(subject, 'test-key', request)).toEqual({ ok: true, contact: { subject, email: 'test@example.test', emailVerified: true } }); });
});

describe('Clerk lifecycle payloads', () => {
  it('extracts only safe, verified identity fields', () => {
    expect(parseClerkLifecycleUser({
      ...payload,
      first_name: ' Judy ',
      last_name: ' Missi ',
      image_url: 'https://images.example.test/user.png',
    })).toEqual({
      subject,
      verifiedEmail: 'test@example.test',
      fullName: 'Judy Missi',
      avatarUrl: 'https://images.example.test/user.png',
    });
  });

  it('rejects malformed users and unsafe avatar URLs', () => {
    expect(parseClerkLifecycleUser({ id: '', image_url: 'javascript:alert(1)' })).toBeNull();
    expect(parseClerkLifecycleUser({ id: subject, image_url: 'javascript:alert(1)' })).toEqual({ subject });
  });
});

describe('Svix webhook verification', () => {
  it('accepts the correct signature and rejects stale or changed content', async () => {
    const eventId = 'evt_test';
    const now = Date.now();
    const timestamp = String(Math.floor(now / 1000));
    const body = JSON.stringify({ type: 'user.updated' });
    const secretBytes = new TextEncoder().encode('test-webhook-secret');
    let binary = '';
    for (const byte of secretBytes) binary += String.fromCharCode(byte);
    const secret = `whsec_${btoa(binary)}`;
    const key = await crypto.subtle.importKey('raw', secretBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const signed = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${eventId}.${timestamp}.${body}`)));
    let signatureBinary = '';
    for (const byte of signed) signatureBinary += String.fromCharCode(byte);
    const signatures = `v1,${btoa(signatureBinary)}`;

    const base = { secret, eventId, timestamp, signatures, body, now };
    expect(await verifySvixSignature(base)).toBe(true);
    expect(await verifySvixSignature({ ...base, body: `${body} ` })).toBe(false);
    expect(await verifySvixSignature({ ...base, now: now + 6 * 60_000 })).toBe(false);
  });
});
