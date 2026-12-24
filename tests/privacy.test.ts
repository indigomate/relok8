import { describe, expect, test, beforeEach, afterEach, vi } from 'vitest';
import { convexTest } from 'convex-test';
import schema from '../convex/schema';
import { api } from '../convex/_generated/api';

const modules = import.meta.glob('../convex/**/*.{ts,js}');
beforeEach(() => {
  vi.stubEnv('CLERK_SECRET_KEY', 'test-only-key');
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const endpoint = new URL(url);
    if (endpoint.origin !== 'https://api.clerk.com' || !endpoint.pathname.startsWith('/v1/users/')) throw new Error('Unexpected network call');
    const subject = decodeURIComponent(endpoint.pathname.slice('/v1/users/'.length));
    return Response.json({
      id: subject, primary_email_address_id: 'primary',
      email_addresses: [{ id: 'primary', email_address: subject + '@example.test', verification: { status: 'verified' } }],
    });
  }));
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const identity = {
  subject: 'private-owner',
  issuer: 'https://clerk.example.test',
  name: 'Exact Private Name',
  pictureUrl: 'https://example.test/me.jpg',
  email: 'private-owner@example.test',
  emailVerified: true,
};

describe('public listing identity and contact privacy', () => {
  test('public listings show the building and verified profile while keeping unit, contacts and account identifiers private', async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity(identity);
    const id = await owner.mutation((api as any).leases.create, {
      title: 'Private Warsaw room',
      address: 'ul. Sekretna 42 / 12',
      city: 'Warsaw',
      district: 'Mokotów',
      monthlyRent: 2500,
      deposit: 2500,
      roomType: 'Private room',
      areaM2: 18,
      moveInDate: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
      leaseEndDate: new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10),
      coordinates: { lat: 52.203456, lng: 21.012345 },
      currentTenant: { name: 'Spoofed Name', status: 'Departing tenant', avatar: 'https://example.test/untrusted.jpg' },
      amenities: [],
      images: [],
      landlordName: 'Exact Landlord Name',
      landlordContactEmail: 'landlord@example.test',
      landlordContactPhone: '+48123456789',
      locale: 'en',
    });

    const listing = await t.query((api as any).leases.getById, { id });
    expect(listing.address).toBe('ul. Sekretna 42');
    expect((await t.query(api.leases.getPublishedById, { id }))?.address).toBe('ul. Sekretna 42');
    expect((await t.query(api.leases.get, {}))[0].address).toBe('ul. Sekretna 42');
    const home = await owner.query(api.domain.read, { operation: 'place', input: { id } });
    expect(home.address).toBe('ul. Sekretna 42 / 12');
    expect(listing.coordinates).toEqual({ lat: 52.203456, lng: 21.012345 });
    expect(listing.currentTenant.name).toBe('Exact Private Name');
    expect(listing.currentTenant.avatar).toBe('https://example.test/me.jpg');
    expect(listing.landlordName).toBe('Exact Landlord Name');
    expect(listing.ownerId).toBeUndefined();
    expect(listing.landlordContactEmail).toBeUndefined();
    expect(listing.landlordContactPhone).toBeUndefined();
  });

  test('conversation participants see the prospect profile name even on an older aliased thread', async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity(identity);
    const prospectIdentity = {
      ...identity,
      subject: 'named-prospect',
      name: 'Interested Person',
      email: 'named-prospect@example.test',
    };
    const prospect = t.withIdentity(prospectIdentity);
    const id = await owner.mutation((api as any).leases.create, {
      title: 'Named Warsaw room', address: 'ul. Jawna 8', city: 'Warsaw', monthlyRent: 2500,
      deposit: 2500, roomType: 'Private room', areaM2: 18,
      moveInDate: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
      leaseEndDate: new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10),
      currentTenant: { name: 'Exact Private Name', status: 'Departing tenant', avatar: '' },
      amenities: [], images: [], locale: 'en', landlordContactPhone: '+48123456789', landlordEmailPending: true,
    });
    await prospect.action((api as any).emailPreferences.syncAccountVerified, { locale: 'en', fullName: 'Interested Person' });
    const thread = await prospect.mutation((api as any).domain.write, { operation: 'createThread', input: { placeId: id } });
    await t.run(async (ctx) => {
      const row = await ctx.db.query('domainRecords').withIndex('by_key', (q) => q.eq('kind', 'thread').eq('key', thread.id)).unique();
      await ctx.db.patch(row!._id, { data: { ...row!.data, prospectName: 'Member OLD1' } });
    });

    const threads = await owner.query((api as any).domain.read, { operation: 'threads', input: { placeId: id } });
    expect(threads[0].prospectName).toBe('Interested Person');

    await prospect.mutation((api as any).domain.write, { operation: 'sendMessage', input: { threadId: thread.id, body: 'Is this still available?' } });
    await owner.mutation((api as any).domain.write, { operation: 'sendMessage', input: { threadId: thread.id, body: 'Yes, it is available.' } });
    const messages = await owner.query((api as any).domain.read, { operation: 'messages', input: { threadId: thread.id } });
    expect(messages.map((message: any) => message.authorName)).toEqual(['Interested Person', 'Exact Private Name']);
  });

  test('a prospect can see the place details without receiving private account identifiers', async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity(identity);
    const prospect = t.withIdentity({ ...identity, subject: 'prospect', email: 'prospect@example.test' });
    const id = await owner.mutation((api as any).leases.create, {
      title: 'Warsaw room', address: 'ul. Jawna 10', city: 'Warsaw', monthlyRent: 2500,
      deposit: 2500, roomType: 'Private room', areaM2: 18,
      moveInDate: '2027-01-01', leaseEndDate: '2027-08-31',
      currentTenant: { name: 'Exact Private Name', status: 'Departing tenant', avatar: '' },
      amenities: [], images: [], locale: 'en', landlordContactPhone: '+48123456789', landlordEmailPending: true,
    });
    await t.run((ctx) => ctx.db.patch(id, { landlordUserId: 'private-landlord-account' }));
    await prospect.mutation((api as any).domain.write, { operation: 'createThread', input: { placeId: id } });

    const [place] = await prospect.query((api as any).domain.read, { operation: 'places', input: { includeProspects: true } });
    expect(place.address).toBe('ul. Jawna 10');
    expect(place.tenantId).toBe('');
    expect(place.landlordId).toBe('');

    const ownerPlace = await owner.query((api as any).domain.read, { operation: 'place', input: { id } });
    expect(ownerPlace.tenantId).toBe('private-owner');
    expect(ownerPlace.landlordId).toBe('private-landlord-account');
  });
});
