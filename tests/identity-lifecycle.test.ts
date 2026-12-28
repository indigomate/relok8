import { describe, expect, test } from 'vitest';
import { convexTest } from 'convex-test';
import schema from '../convex/schema';
import { api, internal } from '../convex/_generated/api';
import { housingTerms, housingTermsVersion } from '../convex/lib/listingTerms';

const modules = import.meta.glob('../convex/**/*.{ts,js}');

describe('signed Clerk lifecycle processing', () => {
  test('creates one profile and processes duplicate events idempotently', async () => {
    const t = convexTest(schema, modules);
    const args = {
      eventId: 'evt_created',
      eventType: 'user.created' as const,
      eventTimestamp: 1_800_000_000_000,
      subject: 'user_123',
      verifiedEmail: 'judy@example.test',
      fullName: 'Judy Missi',
      avatarUrl: 'https://images.example.test/judy.png',
    };
    expect(await t.mutation((internal as any).clerkWebhooks.processLifecycleEvent, args)).toEqual({ duplicate: false, outcome: 'processed' });
    expect(await t.mutation((internal as any).clerkWebhooks.processLifecycleEvent, args)).toEqual({ duplicate: true, outcome: 'processed' });
    const profiles = await t.run((ctx) => ctx.db.query('profiles').collect());
    expect(profiles).toHaveLength(1);
    expect(profiles[0]).toMatchObject({ userId: 'user_123', email: 'judy@example.test', accountStatus: 'active' });
    expect(await t.run((ctx) => ctx.db.query('identityWebhookEvents').collect())).toHaveLength(1);
  });

  test('ignores stale updates and never resurrects a deleted account', async () => {
    const t = convexTest(schema, modules);
    const process = (args: Record<string, unknown>) => t.mutation((internal as any).clerkWebhooks.processLifecycleEvent, {
      eventType: 'user.updated',
      subject: 'user_123',
      ...args,
    });
    await process({ eventId: 'evt_new', eventTimestamp: 1_800_000_000_000, verifiedEmail: 'new@example.test', fullName: 'Kept Name' });
    expect(await process({ eventId: 'evt_old', eventTimestamp: 1_700_000_000_000, verifiedEmail: 'old@example.test' })).toMatchObject({ outcome: 'ignored_stale' });
    let profile = await t.run((ctx) => ctx.db.query('profiles').withIndex('by_userId', (query) => query.eq('userId', 'user_123')).unique());
    expect(profile?.email).toBe('new@example.test');

    await t.mutation((internal as any).clerkWebhooks.processLifecycleEvent, {
      eventId: 'evt_deleted',
      eventType: 'user.deleted',
      eventTimestamp: 1_900_000_000_000,
      subject: 'user_123',
    });
    profile = await t.run((ctx) => ctx.db.query('profiles').withIndex('by_userId', (query) => query.eq('userId', 'user_123')).unique());
    expect(profile).toMatchObject({ accountStatus: 'deleted', isVerified: false });
    expect(profile?.email).toBeUndefined();
    expect(profile?.fullName).toBeUndefined();

    expect(await process({ eventId: 'evt_after_delete', eventTimestamp: 2_000_000_000_000, verifiedEmail: 'return@example.test' })).toMatchObject({ outcome: 'ignored_deleted' });
    profile = await t.run((ctx) => ctx.db.query('profiles').withIndex('by_userId', (query) => query.eq('userId', 'user_123')).unique());
    expect(profile?.accountStatus).toBe('deleted');
    expect(profile?.email).toBeUndefined();
  });

  test('account deletion pauses owned listings and revokes pending invitations and applications', async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity({
      subject: 'owner_del',
      issuer: 'https://clerk.example.test',
      name: 'Owner Delete',
      email: 'owner_del@example.test',
      emailVerified: true,
    });
    const applicant = t.withIdentity({
      subject: 'app_del',
      issuer: 'https://clerk.example.test',
      name: 'Applicant Delete',
      email: 'app_del@example.test',
      emailVerified: true,
    });
    const listingId = await owner.mutation(api.leases.create, {
      title: 'Room before delete',
      address: 'Test Street 10',
      city: 'Warsaw',
      monthlyRent: 2100,
      deposit: 2100,
      roomType: 'Studio',
      areaM2: 24,
      moveInDate: '2027-01-01',
      leaseEndDate: '2027-06-30',
      amenities: [],
      images: [],
      landlordContactEmail: 'landlord@example.test',
      landlordContactPhone: '+48123456789',
    });
    const appId = await applicant.mutation(api.workflow.request, {
      listingId,
      message: 'Applying before account deletion.',
      termsAccepted: true,
      termsVersion: housingTermsVersion(housingTerms((await t.query(api.leases.getById, { id: listingId }))!)),
    });
    await t.mutation((internal as any).propertyMigration.backfillLease, { leaseId: listingId });

    await t.mutation((internal as any).clerkWebhooks.processLifecycleEvent, {
      eventId: 'evt_del_applicant',
      eventType: 'user.deleted',
      eventTimestamp: 1_900_000_000_000,
      subject: 'app_del',
    });
    const appDoc = (await t.run((ctx) => ctx.db.get(appId))) as { data?: Record<string, unknown> } | null;
    expect(appDoc?.data).toMatchObject({ status: 'withdrawn', reason: 'Account deleted' });

    await t.mutation((internal as any).clerkWebhooks.processLifecycleEvent, {
      eventId: 'evt_del_owner',
      eventType: 'user.deleted',
      eventTimestamp: 1_900_000_000_100,
      subject: 'owner_del',
    });
    const lease = await t.run((ctx) => ctx.db.get(listingId));
    expect(lease?.status).toBe('PAUSED');
    const v2Listings = await t.run((ctx) => ctx.db.query('propertyListings').withIndex('by_legacy_lease', (q) => q.eq('legacyLeaseId', listingId)).collect());
    expect(v2Listings[0]?.status).toBe('paused');
    const rels = await t.run((ctx) => ctx.db.query('propertyRelationships').withIndex('by_user', (q) => q.eq('userId', 'owner_del')).collect());
    expect(rels[0]?.status).toBe('revoked');
    const invites = await t.run((ctx) => ctx.db.query('domainRecords').withIndex('by_owner', (q) => q.eq('kind', 'invitation').eq('ownerId', 'owner_del')).collect());
    expect(invites.every((inv) => inv.data?.status === 'revoked')).toBe(true);
  });
});
