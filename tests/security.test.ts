import { describe, test, expect, vi } from 'vitest';
import { convexTest } from 'convex-test';
import schema from '../convex/schema';
import { api, internal } from '../convex/_generated/api';
import { invitationKey } from '../convex/lib/invitations';
const modules = import.meta.glob('../convex/**/*.{ts,js}');
const identity = (subject: string, email = `${subject}@example.test`, verified = true) => ({ subject, issuer: 'https://clerk.example.test', name: subject, email, emailVerified: verified });
const listing = { title: 'Student room', address: 'Test Street 1', city: 'Warsaw', monthlyRent: 2000, deposit: 2000, roomType: 'Studio', areaM2: 25, floor: 2, moveInDate: '2027-01-01', leaseEndDate: '2027-06-30', amenities: [], images: [], landlordContactEmail: 'landlord@example.test', landlordContactPhone: '+48123456789' };
function setup() { const t = convexTest(schema, modules); return { t, owner: t.withIdentity(identity('owner')), a: t.withIdentity(identity('a')), b: t.withIdentity(identity('b')), landlord: t.withIdentity(identity('landlord')) }; }
const read = (client: any, operation: string, input: any = {}) => client.query(api.domain.read, { operation, input });
const write = (client: any, operation: string, input: any = {}) => client.mutation(api.domain.write, { operation, input });
async function connectLandlord(owner: any, landlord: any, placeId: string) {
  const { token } = await write(owner, 'invitation', { placeId, email: 'landlord@example.test', role: 'landlord', scheduleDelivery: false });
  await landlord.mutation((internal as any).domain.acceptInvitationInternal, { token, subject: 'landlord', email: 'landlord@example.test' });
}

describe('authentication and ownership', () => {
  test('public catalog remains readable but anonymous writes are rejected', async () => {
    const { t } = setup();
    expect(await t.query(api.leases.get, {})).toEqual([]);
    await expect(t.mutation(api.leases.create, listing)).rejects.toThrow('Authentication required');
    await expect(read(t, 'threads')).rejects.toThrow('Authentication required');
  });
  test('only the creator can delete a lease', async () => {
    const { owner, a } = setup(); const id = await owner.mutation(api.leases.create, listing);
    await expect(a.mutation(api.leases.deleteLease, { id })).rejects.toThrow('Forbidden');
    expect((await owner.mutation(api.leases.deleteLease, { id })).success).toBe(true);
  });
  test('caller cannot impersonate another user in favorites or profiles', async () => {
    const { a } = setup();
    await expect(a.mutation(api.favorites.addFavorite, { userId: 'b', listingId: 'x' })).rejects.toThrow('Forbidden');
    await expect(a.mutation(api.profiles.upsertProfile, { userId: 'b', isVerified: true, role: 'landlord' })).rejects.toThrow('Forbidden');
  });
  test('profile writes cannot grant verification or privileged roles', async () => {
    const { a } = setup();
    await a.mutation(api.profiles.upsertProfile, { userId: 'a', isVerified: true, role: 'landlord', email: 'victim@example.test' });
    const profile = await a.query(api.profiles.getProfile, { userId: 'a' });
    expect(profile).toMatchObject({ isVerified: false, role: 'member', email: 'a@example.test' });
  });
  test('public catalog redacts private contact, ownership and workflow fields', async () => {
    const { t, owner } = setup(); const id = await owner.mutation(api.leases.create, listing);
    await t.run(async ctx => { await ctx.db.patch(id, { landlordContactPhone: '+48123456789', placeState: { exitNotes: 'private' } }); });
    const doc = await t.query(api.leases.getById, { id });
    expect(doc).not.toHaveProperty('landlordContactPhone'); expect(doc).not.toHaveProperty('ownerId'); expect(doc).not.toHaveProperty('landlordContactEmail'); expect(doc).not.toHaveProperty('placeState');
  });
  test('an arbitrary email cannot read landlord inventory', async () => {
    const { owner, a } = setup(); await owner.mutation(api.leases.create, listing);
    expect(await a.query(api.leases.getByLandlordEmail, { email: 'landlord@example.test' })).toEqual([]);
  });
});

describe('support delivery', () => {
  test('includes the selected topic in the support email', async () => {
    const { a } = setup();
    const previous = {
      key: process.env.RESEND_API_KEY,
      from: process.env.RESEND_FROM_EMAIL,
      to: process.env.SUPPORT_EMAIL
    };
    process.env.RESEND_API_KEY = 'test-key';
    process.env.RESEND_FROM_EMAIL = 'Relok8 <support@example.test>';
    process.env.SUPPORT_EMAIL = 'desk@example.test';
    const fetchMock = vi.fn(async (_input: string | URL | Request, _init?: RequestInit) => new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    try {
      await a.action(api.services.contact, {
        name: 'A',
        email: 'a@example.test',
        subject: 'Question',
        message: 'Please help',
        topic: 'lease takeover'
      });
      const request = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
      expect(request.subject).toContain('lease takeover');
      expect(request.text).toContain('Topic: lease takeover');
    } finally {
      vi.unstubAllGlobals();
      if (previous.key === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = previous.key;
      if (previous.from === undefined) delete process.env.RESEND_FROM_EMAIL; else process.env.RESEND_FROM_EMAIL = previous.from;
      if (previous.to === undefined) delete process.env.SUPPORT_EMAIL; else process.env.SUPPORT_EMAIL = previous.to;
    }
  });
});

describe('private messaging and invitations', () => {
  test('an inquiry requires a real profile name', async () => {
    const { t, owner } = setup();
    const unnamed = t.withIdentity({ subject: 'unnamed', issuer: 'https://clerk.example.test', email: 'unnamed@example.test', emailVerified: true });
    const placeId = await owner.mutation(api.leases.create, listing);
    await expect(write(unnamed, 'createThread', { placeId })).rejects.toThrow('Add your first and last name');
  });

  test('listing participants receive an actionable self-message error', async () => {
    const { owner, landlord } = setup();
    const placeId = await owner.mutation(api.leases.create, listing);
    await connectLandlord(owner, landlord, placeId);
    for (const participant of [owner, landlord]) {
      await expect(write(participant, 'createThread', { placeId })).rejects.toThrow('separate account');
    }
  });

  test('prospect and owner can message; an unrelated user cannot read or send', async () => {
    const { owner, a, b } = setup(); const placeId = await owner.mutation(api.leases.create, listing);
    const thread = await write(a, 'createThread', { placeId });
    await write(a, 'sendMessage', { threadId: thread.id, body: 'Can I view the room?' });
    expect(await read(owner, 'threads')).toEqual([expect.objectContaining({ id: thread.id, unreadFor: ['owner'] })]);
    expect(await read(b, 'threads')).toEqual([]);
    expect((await read(owner, 'messages', { threadId: thread.id }))[0].body).toBe('Can I view the room?');
    await expect(read(b, 'messages', { threadId: thread.id })).rejects.toThrow('Forbidden');
    await expect(write(b, 'sendMessage', { threadId: thread.id, body: 'Spoof' })).rejects.toThrow('Forbidden');
  });
  test('conversation and message deletion is private, reversible, and a new reply restores the contact', async () => {
    const { owner, a } = setup(); const placeId = await owner.mutation(api.leases.create, listing);
    const thread = await write(a, 'createThread', { placeId });
    const { message } = await write(a, 'sendMessage', { threadId: thread.id, body: 'Can I view the room?' });

    await write(owner, 'hideMessage', { messageId: message.id });
    expect(await read(owner, 'messages', { threadId: thread.id })).toEqual([]);
    expect(await read(a, 'messages', { threadId: thread.id })).toEqual([expect.objectContaining({ id: message.id })]);
    await write(owner, 'restoreMessage', { messageId: message.id });
    expect(await read(owner, 'messages', { threadId: thread.id })).toEqual([expect.objectContaining({ id: message.id })]);

    await write(a, 'hideThread', { threadId: thread.id });
    expect(await read(a, 'threads')).toEqual([]);
    expect(await read(owner, 'threads')).toEqual([expect.objectContaining({ id: thread.id })]);
    await write(owner, 'sendMessage', { threadId: thread.id, body: 'Yes, tomorrow works.' });
    expect(await read(a, 'threads')).toEqual([expect.objectContaining({ id: thread.id })]);

    await write(a, 'hideThread', { threadId: thread.id });
    await write(a, 'restoreThread', { threadId: thread.id });
    expect(await read(a, 'threads')).toEqual([expect.objectContaining({ id: thread.id })]);
  });
  test('private room uses the actual place ID and excludes prospects', async () => {
    const { owner, landlord, a } = setup(); const placeId = await owner.mutation(api.leases.create, listing);
    await connectLandlord(owner, landlord, placeId);
    await write(owner, 'roomMessage', { placeId, body: 'Private contract question' });
    expect((await read(landlord, 'roomMessages', { placeId }))[0].body).toBe('Private contract question');
    await expect(read(a, 'roomMessages', { placeId })).rejects.toThrow('Forbidden');
  });
  test('tenant cannot perform landlord approval decisions', async () => {
    const { owner, landlord } = setup(); const placeId = await owner.mutation(api.leases.create, listing);
    await connectLandlord(owner, landlord, placeId);
    await write(owner, 'requestExit', { placeId, leaveDate: '2027-02-01' });
    await expect(write(owner, 'decideExit', { placeId, decision: 'approve' })).rejects.toThrow('Forbidden');
    expect((await write(landlord, 'decideExit', { placeId, decision: 'approve' })).status).toBe('available_for_takeover');
  });
  test('invitation is bound to verified recipient and cannot be replayed', async () => {
    const { owner, a, landlord } = setup(); const placeId = await owner.mutation(api.leases.create, listing);
    const { token } = await write(owner, 'invitation', { placeId, email: 'landlord@example.test', role: 'landlord', scheduleDelivery: false });
    await expect(a.mutation((internal as any).domain.acceptInvitationInternal, { token, subject: 'a', email: 'a@example.test' })).rejects.toThrow('Invalid or expired');
    expect((await landlord.mutation((internal as any).domain.acceptInvitationInternal, { token, subject: 'landlord', email: 'landlord@example.test' })).success).toBe(true);
    await expect(landlord.mutation((internal as any).domain.acceptInvitationInternal, { token, subject: 'landlord', email: 'landlord@example.test' })).rejects.toThrow('Invalid or expired');
  });
  test('only the notification recipient can mark it read', async () => {
    const { owner, a, b } = setup(); const placeId = await owner.mutation(api.leases.create, listing);
    const thread = await write(a, 'createThread', { placeId }); await write(a, 'sendMessage', { threadId: thread.id, body: 'Hello' });
    const [notification] = await read(owner, 'notifications');
    await expect(write(b, 'markRead', { id: notification.id })).rejects.toThrow('Forbidden');
    await write(owner, 'markRead', { id: notification.id });
    expect((await read(owner, 'notifications'))[0].readAt).toBeTypeOf('number');
  });
  test('only the notification recipient can delete and undo it', async () => {
    const { owner, a, b } = setup(); const placeId = await owner.mutation(api.leases.create, listing);
    const thread = await write(a, 'createThread', { placeId });
    await write(a, 'sendMessage', { threadId: thread.id, body: 'Hello' });
    const [notification] = await read(owner, 'notifications');
    await expect(write(b, 'hideNotification', { id: notification.id })).rejects.toThrow('Forbidden');
    await write(owner, 'hideNotification', { id: notification.id });
    expect(await read(owner, 'notifications')).toEqual([]);
    await write(owner, 'restoreNotification', { id: notification.id });
    expect(await read(owner, 'notifications')).toEqual([expect.objectContaining({ id: notification.id })]);
  });
});

describe('reservations and unavailable services', () => {
  test('reservation identity is verified, holders cannot be displaced or extended', async () => {
    const { t, owner, a, b } = setup(); const leaseId = await owner.mutation(api.leases.create, listing);
    await expect(a.mutation(api.leases.reserve, { leaseId, userId: 'b' })).rejects.toThrow('Forbidden');
    const first = await a.mutation(api.leases.reserve, { leaseId, userId: 'a', userName: 'Spoofed Name' });
    expect((await t.run(ctx => ctx.db.get(leaseId)))?.reservedByName).toBe('a');
    await expect(b.mutation(api.leases.reserve, { leaseId, userId: 'b' })).rejects.toThrow('held');
    await expect(b.mutation(api.leases.release, { leaseId })).rejects.toThrow('Forbidden');
    expect((await a.mutation(api.leases.reserve, { leaseId, userId: 'a' })).lockedUntil).toBe(first.lockedUntil);
    expect(await a.mutation(api.leases.release, { leaseId })).toBe(true);
  });
  test('landlord approval requires verified identity and an unexpired request', async () => {
    const { t, owner, a, landlord } = setup(); const leaseId = await owner.mutation(api.leases.create, listing);
    await a.mutation(api.leases.requestTakeover, { leaseId, studentName: 'A' });
    await expect(a.mutation(api.leases.approveTakeover, { leaseId })).rejects.toThrow('Forbidden');
    const unverified = t.withIdentity(identity('unbound-landlord', 'landlord@example.test', false));
    await expect(unverified.mutation(api.leases.approveTakeover, { leaseId })).rejects.toThrow('Forbidden');
    await connectLandlord(owner, landlord, leaseId);
    await expect(unverified.mutation(api.leases.approveTakeover, { leaseId })).rejects.toThrow('Forbidden');
    expect((await landlord.mutation(api.leases.approveTakeover, { leaseId })).success).toBe(true);
    await expect(a.mutation(api.leases.release, { leaseId })).rejects.toThrow('Forbidden');
  });
  test('invalid listings and destructive admin calls fail', async () => {
    const { owner, a } = setup();
    await expect(owner.mutation(api.leases.create, { ...listing, monthlyRent: -1 })).rejects.toThrow('Invalid');
    await expect(a.mutation(api.leases.clearAllLeases, {})).rejects.toThrow('Forbidden');
  });
  test('payment and WhatsApp endpoints never fabricate success', async () => {
    const { a } = setup();
    await expect(a.action(api.payments.createEscrowIntent, {})).rejects.toThrow('not enabled');
    await expect(a.mutation(api.payments.captureEscrow, {})).rejects.toThrow('not enabled');
    await expect(a.action(api.whatsapp.handleWebhookReply, {})).rejects.toThrow('signed WhatsApp webhook');
  });
  test('subscriptions require the verified account email and cannot leak subscribers', async () => {
    const { a } = setup();
    await expect(a.mutation(api.subscribers.subscribe, { email: 'victim@example.test', city: 'Warsaw' })).rejects.toThrow('verified account');
    await a.mutation(api.subscribers.subscribe, { email: 'a@example.test', city: 'Warsaw' });
    await expect(a.query(api.subscribers.getAllSubscribers, {})).rejects.toThrow('Forbidden');
  });
});

describe('expiry, quotas, and data integrity', () => {
  test('an expired reservation can be acquired by a different user', async () => {
    const { t, owner, a, b } = setup(); const leaseId = await owner.mutation(api.leases.create, listing);
    await a.mutation(api.leases.reserve, { leaseId, userId: 'a' });
    await t.run(ctx => ctx.db.patch(leaseId, { lockedUntil: Date.now() - 1 }));
    expect((await b.mutation(api.leases.reserve, { leaseId, userId: 'b' })).success).toBe(true);
  });
  test('landlord cannot approve an expired request', async () => {
    const { t, owner, a, landlord } = setup(); const leaseId = await owner.mutation(api.leases.create, listing);
    await connectLandlord(owner, landlord, leaseId);
    await a.mutation(api.leases.requestTakeover, { leaseId, studentName: 'A' });
    await t.run(ctx => ctx.db.patch(leaseId, { lockedUntil: Date.now() - 1 }));
    await expect(landlord.mutation(api.leases.approveTakeover, { leaseId })).rejects.toThrow('expired');
  });
  test('takeover requests cannot displace another active holder', async () => {
    const { owner, a, b } = setup(); const leaseId = await owner.mutation(api.leases.create, listing);
    await a.mutation(api.leases.reserve, { leaseId, userId: 'a' });
    await expect(b.mutation(api.leases.requestTakeover, { leaseId, studentName: 'B' })).rejects.toThrow('unavailable');
  });
  test('expired invitations are rejected even for the correct recipient', async () => {
    const { t, owner, landlord } = setup(); const placeId = await owner.mutation(api.leases.create, listing);
    const { token } = await write(owner, 'invitation', { placeId, email: 'landlord@example.test', role: 'landlord', scheduleDelivery: false });
    const key = await invitationKey(token);
    await t.run(async ctx => { const row = await ctx.db.query('domainRecords').withIndex('by_key', q => q.eq('kind', 'invitation').eq('key', key)).unique(); await ctx.db.patch(row!._id, { data: { ...row!.data, createdAt: Date.now() - 8 * 86400000 } }); });
    await expect(landlord.mutation((internal as any).domain.acceptInvitationInternal, { token, subject: 'landlord', email: 'landlord@example.test' })).rejects.toThrow('Invalid or expired');
  });
  test('place edits cannot overwrite ownership or identity', async () => {
    const { t, owner, a } = setup(); const placeId = await owner.mutation(api.leases.create, listing);
    await write(owner, 'updatePlace', { placeId, updates: { title: 'Updated room', ownerId: 'a', landlordUserId: 'a' } });
    const lease = await t.run(ctx => ctx.db.get(placeId));
    expect(lease?.ownerId).toBe('owner'); expect(lease?.landlordUserId).toBeUndefined();
    await expect(write(a, 'updatePlace', { placeId, updates: { title: 'Hijack' } })).rejects.toThrow('Forbidden');
  });
  test('listing creation is rate limited in a durable transaction', async () => {
    const { owner } = setup();
    for (let i = 0; i < 5; i++) {
      const id = await owner.mutation(api.leases.create, listing);
      await owner.mutation(api.leases.deleteLease, {id});
    }
    await expect(owner.mutation(api.leases.create, listing)).rejects.toThrow('Too many requests');
  });
  test('anonymous AI and upload actions are rejected before provider work', async () => {
    const { t } = setup();
    await expect(t.action(api.services.ask, { question: 'Hello' })).rejects.toThrow('Authentication required');
    await expect(t.mutation(api.uploads.generateUploadUrl, {})).rejects.toThrow('Authentication required');
  });
  test('Onlo sessions, preferences and feedback are account bound', async () => {
    const { t, a, b } = setup();
    const sessionId = await t.run(async (ctx) => ctx.db.insert('onloSessions', {
      userId: 'a', scope: 'general', locale: 'en', createdAt: Date.now(), updatedAt: Date.now(),
    }));
    await t.run(async (ctx) => ctx.db.insert('onloSessionMessages', {
      sessionId, userId: 'a', role: 'user', content: 'Private question', createdAt: Date.now(),
    }));
    await expect(b.query((api as any).onloSessions.messages, { sessionId })).rejects.toThrow('Onlo session not found');
    await a.mutation((api as any).onloSessions.updatePreferences, { memoryEnabled: true, locale: 'en', cities: ['Warsaw'] });
    expect(await a.query((api as any).onloSessions.myPreferences, {})).toMatchObject({ memoryEnabled: true, cities: ['Warsaw'] });
    await expect(t.query((api as any).onloSessions.myPreferences, {})).rejects.toThrow('Authentication required');
    await a.mutation((api as any).onloSessions.deleteSession, { sessionId });
    expect(await t.run((ctx) => ctx.db.get(sessionId))).toBeNull();
  });
  test('listing photos must be uploaded by the listing owner', async () => {
    const { owner } = setup();
    await expect(owner.mutation(api.leases.create, { ...listing, images: ['https://example.test/other-user-photo.jpg'] })).rejects.toThrow('own uploaded photos');
  });
  test('saved listings are account bound and shared by both client paths', async () => {
    const { owner, a, b } = setup(); const placeId = await owner.mutation(api.leases.create, listing);
    await write(a, 'toggleSaved', { placeId });
    expect(await a.query(api.favorites.getUserFavorites, { userId: 'a' })).toEqual([placeId]);
    expect(await read(b, 'saved')).toEqual([]);
  });
  test('legacy inquiry and favorite endpoints reject self, missing and closed listings', async () => {
    const { t, owner, a } = setup();
    const placeId = await owner.mutation(api.leases.create, listing);
    await expect(owner.mutation(api.inquiries.sendInquiry, { listingId: placeId, tenantName: 'Owner', tenantEmail: 'ignored@example.test', message: 'Mine' })).rejects.toThrow('own listing');
    await expect(a.mutation(api.favorites.addFavorite, { userId: 'a', listingId: 'not-a-listing' })).rejects.toThrow('unavailable');
    await t.run((ctx) => ctx.db.patch(placeId, { status: 'PAUSED' }));
    await expect(a.mutation(api.inquiries.sendInquiry, { listingId: placeId, tenantName: 'Applicant', tenantEmail: 'ignored@example.test', message: 'Viewing?' })).rejects.toThrow('unavailable');
    await expect(a.mutation(api.favorites.addFavorite, { userId: 'a', listingId: placeId })).rejects.toThrow('unavailable');
  });
  test('legacy inquiries and takeover holds use the authenticated name, not client claims', async () => {
    const { t, owner, a } = setup();
    const inquiryPlaceId = await owner.mutation(api.leases.create, listing);
    const inquiryId = await a.mutation(api.inquiries.sendInquiry, {
      listingId: inquiryPlaceId,
      tenantName: 'Spoofed Name',
      tenantEmail: 'spoofed@example.test',
      message: 'Can I view this place?',
    });
    expect(await t.run(ctx => ctx.db.get(inquiryId))).toMatchObject({ tenantName: 'a', tenantEmail: 'a@example.test' });

    const takeoverPlaceId = inquiryPlaceId;
    await a.mutation(api.leases.requestTakeover, { leaseId: takeoverPlaceId, studentName: 'Another Spoof' });
    const takeover = await t.run(ctx => ctx.db.get(takeoverPlaceId));
    expect(takeover?.reservedByName).toBe('a');
  });
  test('takeover and profile inputs are bounded and validated', async () => {
    const { owner, a } = setup();
    const placeId = await owner.mutation(api.leases.create, listing);
    await expect(a.mutation(api.leases.requestTakeover, { leaseId: placeId, studentName: 'Ignored', studentPhone: 'not-a-phone' })).rejects.toThrow('Invalid takeover request');
    await expect(a.mutation(api.profiles.upsertProfile, { userId: 'a', fullName: 'x'.repeat(151) })).rejects.toThrow('Invalid name');
    await expect(a.mutation(api.profiles.upsertProfile, { userId: 'a', avatarUrl: 'javascript:alert(1)' })).rejects.toThrow('Invalid avatar URL');
    await expect(a.mutation(api.profiles.upsertProfile, { userId: 'a', phoneNumber: 'not-a-phone' })).rejects.toThrow('Invalid phone number');
  });
  test('exit notifications are visible only to the verified landlord recipient', async () => {
    const { owner, a, landlord } = setup(); const placeId = await owner.mutation(api.leases.create, listing);
    await connectLandlord(owner, landlord, placeId);
    await write(owner, 'requestExit', { placeId, leaveDate: '2027-02-01' });
    expect((await read(landlord, 'notifications')).length).toBe(1);
    expect(await read(a, 'notifications')).toEqual([]);
  });
});

describe('Property Connect invitation protection', () => {
  test('tokens are generated by the server and only a digest is stored in the authorization record', async () => {
    const { t, owner } = setup();
    const placeId = await owner.mutation(api.leases.create, listing);
    const { token } = await write(owner, 'invitation', {
      placeId,
      email: 'landlord@example.test',
      role: 'landlord',
      token: 'a'.repeat(64),
      scheduleDelivery: false,
    });
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(token).not.toBe('a'.repeat(64));
    const tokenKey = await invitationKey(token);
    const rows = await t.run((ctx) => ctx.db.query('domainRecords').withIndex('by_kind', (query) => query.eq('kind', 'invitation')).collect());
    const issued = rows.find((row) => row.key === tokenKey);
    expect(issued).toBeTruthy();
    expect(JSON.stringify(issued)).not.toContain(token);
  });

  test('revoked invitation cannot be accepted or previewed', async () => {
    const { owner, landlord } = setup();
    const placeId = await owner.mutation(api.leases.create, listing);
    const { token } = await write(owner, 'invitation', { placeId, email: 'landlord@example.test', role: 'landlord', scheduleDelivery: false });
    await write(owner, 'revokeInvitation', { placeId, token });
    const args = { token, subject: 'landlord', email: 'landlord@example.test' };
    await expect(landlord.mutation((internal as any).domain.acceptInvitationInternal, args)).rejects.toThrow('Invalid or expired');
    expect(await landlord.query((internal as any).workflow.invitationPreviewInternal, args)).toHaveProperty('error');
  });

  test('a competing invitation cannot overwrite an established landlord', async () => {
    const { t, owner, landlord, a } = setup();
    const placeId = await owner.mutation(api.leases.create, listing);
    const first = await write(owner, 'invitation', { placeId, email: 'landlord@example.test', role: 'landlord', scheduleDelivery: false });
    const second = await write(owner, 'invitation', { placeId, email: 'a@example.test', role: 'landlord', scheduleDelivery: false });
    await expect(landlord.mutation((internal as any).domain.acceptInvitationInternal, { token: first.token, subject: 'landlord', email: 'landlord@example.test' })).rejects.toThrow('Invalid or expired');
    await a.mutation((internal as any).domain.acceptInvitationInternal, { token: second.token, subject: 'a', email: 'a@example.test' });
    expect((await t.run((ctx) => ctx.db.get(placeId)))?.landlordUserId).toBe('a');
    await expect(write(owner, 'invitation', { placeId, email: 'a@example.test', role: 'landlord', scheduleDelivery: false })).rejects.toThrow('reassignment');
  });

  test('an invitation from a former tenant cannot be accepted', async () => {
    const { t, owner, landlord } = setup();
    const placeId = await owner.mutation(api.leases.create, listing);
    const { token } = await write(owner, 'invitation', { placeId, email: 'landlord@example.test', role: 'landlord', scheduleDelivery: false });
    await t.run((ctx) => ctx.db.patch(placeId, { ownerId: 'new-tenant' }));
    await expect(landlord.mutation((internal as any).domain.acceptInvitationInternal, { token, subject: 'landlord', email: 'landlord@example.test' })).rejects.toThrow('Invalid or expired');
  });
});

describe('concurrent holds and deletion consistency', () => {
  test('competing reservations have exactly one successful holder', async () => {
    const { owner, a, b } = setup(); const leaseId = await owner.mutation(api.leases.create, listing);
    const results = await Promise.allSettled([a.mutation(api.leases.reserve, { leaseId, userId: 'a' }), b.mutation(api.leases.reserve, { leaseId, userId: 'b' })]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter(r => r.status === 'rejected')).toHaveLength(1);
  });
  test('deleting a listing removes dependent messages and favorites without breaking the inbox', async () => {
    const { owner, a } = setup(); const placeId = await owner.mutation(api.leases.create, listing);
    const thread = await write(a, 'createThread', { placeId }); await write(a, 'sendMessage', { threadId: thread.id, body: 'Hello' });
    await write(a, 'toggleSaved', { placeId });
    await owner.mutation(api.leases.deleteLease, { id: placeId });
    expect(await read(a, 'threads')).toEqual([]);
    expect(await a.query(api.favorites.getUserFavorites, { userId: 'a' })).toEqual([]);
  });

  test('indexed inquiry and AI message queries remain strictly account-scoped', async () => {
    const { t, owner, a, b } = setup();
    const placeId = await owner.mutation(api.leases.create, listing);

    await a.mutation(api.inquiries.sendInquiry, {
      listingId: placeId,
      tenantName: 'A',
      tenantEmail: 'a@example.test',
      message: 'Private viewing request from A',
    });
    expect(await a.query(api.inquiries.getInquiries, {})).toHaveLength(1);
    expect(await owner.query(api.inquiries.getInquiries, {})).toHaveLength(1);
    expect(await b.query(api.inquiries.getInquiries, {})).toEqual([]);

    await a.mutation((internal as any).aiMessages.saveExchange, {
      listingId: placeId,
      prompt: 'Is meldunek included?',
      answer: 'Check the listing rules.',
    });
    expect(await a.query(api.aiMessages.mine, {})).toHaveLength(2);
    expect(await a.query(api.aiMessages.getListingMessages, { listingId: placeId })).toHaveLength(2);
    expect(await b.query(api.aiMessages.mine, {})).toEqual([]);
    expect(await b.query(api.aiMessages.getListingMessages, { listingId: placeId })).toEqual([]);
    expect(await owner.query(api.aiMessages.getListingMessages, { listingId: placeId })).toEqual([]);

    await owner.mutation(api.leases.deleteLease, { id: placeId });
    expect(await a.query(api.aiMessages.mine, {})).toEqual([]);
    expect(await t.run((ctx) => ctx.db.query('aiMessages').collect())).toEqual([]);
  });
});

