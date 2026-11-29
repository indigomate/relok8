import { describe, expect, test } from 'vitest';
import { convexTest } from 'convex-test';
import schema from '../convex/schema';
import { internal } from '../convex/_generated/api';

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
});
