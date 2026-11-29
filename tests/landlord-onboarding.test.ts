import { describe, expect, test } from 'vitest';
import { convexTest } from 'convex-test';
import schema from '../convex/schema';
import { api, internal } from '../convex/_generated/api';

const modules = import.meta.glob('../convex/**/*.{ts,js}');
const identity = {
  subject: 'listing-owner',
  issuer: 'https://clerk.example.test',
  name: 'Listing Owner',
  email: 'listing-owner@example.test',
  emailVerified: true,
};
const base = {
  title: 'Room requiring landlord approval',
  address: 'Test Street 8',
  city: 'Warsaw',
  monthlyRent: 2200,
  deposit: 2200,
  roomType: 'Private room',
  areaM2: 18,
  moveInDate: '2027-01-01',
  leaseEndDate: '2027-06-30',
  amenities: [],
  images: [],
  landlordContactPhone: '+48123456789',
  locale: 'en' as const,
};

describe('landlord contact onboarding', () => {
  test('server requires a phone and either a valid email or an explicit add-later choice', async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity(identity);
    await expect(owner.mutation(api.leases.create, { ...base, landlordContactPhone: undefined, landlordEmailPending: true }))
      .rejects.toThrow('Invalid landlord phone number');
    await expect(owner.mutation(api.leases.create, base))
      .rejects.toThrow('Add the landlord email');
    await expect(owner.mutation(api.leases.create, { ...base, landlordContactEmail: 'not-an-email' }))
      .rejects.toThrow('valid landlord email');
  });

  test('publishing with an email stores it privately and automatically queues a secure invitation', async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity(identity);
    const id = await owner.mutation(api.leases.create, {
      ...base,
      landlordContactEmail: ' Landlord@Example.Test ',
    });
    const lease = await t.run((ctx) => ctx.db.get(id));
    expect(lease?.landlordContactEmail).toBe('landlord@example.test');
    expect(lease?.landlordEmailPending).toBe(false);
    const invitations = await t.run((ctx) => ctx.db.query('domainRecords').withIndex('by_kind', (q) => q.eq('kind', 'invitation')).collect());
    expect(invitations).toHaveLength(1);
    expect(invitations[0].data).toMatchObject({ email: 'landlord@example.test', role: 'landlord', status: 'pending' });
    const deliveries = await t.run((ctx) => ctx.db.query('emailDeliveries').collect());
    expect(deliveries.some((delivery) => delivery.template === 'landlord_invitation' && delivery.recipient === 'landlord@example.test')).toBe(true);
  });

  test('publishing without the email starts reminders and adding it later sends the invitation', async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity(identity);
    const id = await owner.mutation(api.leases.create, { ...base, landlordEmailPending: true });
    let lease = await t.run((ctx) => ctx.db.get(id));
    expect(lease?.landlordEmailPending).toBe(true);
    let deliveries = await t.run((ctx) => ctx.db.query('emailDeliveries').collect());
    expect(deliveries.some((delivery) => delivery.template === 'landlord_email_reminder' && delivery.recipient === identity.email)).toBe(true);

    await owner.mutation(api.domain.write, {
      operation: 'invitation',
      input: { placeId: id, email: 'later-landlord@example.test', role: 'landlord', locale: 'en', scheduleDelivery: false },
    });
    lease = await t.run((ctx) => ctx.db.get(id));
    expect(lease?.landlordEmailPending).toBe(false);
    expect(lease?.landlordContactEmail).toBe('later-landlord@example.test');
    deliveries = await t.run((ctx) => ctx.db.query('emailDeliveries').collect());
    expect(deliveries.some((delivery) => delivery.template === 'landlord_invitation' && delivery.recipient === 'later-landlord@example.test')).toBe(true);
  });

  test('daily automation sends staged follow-ups without duplicating a stage', async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity(identity);
    const id = await owner.mutation(api.leases.create, { ...base, landlordEmailPending: true });
    await t.run((ctx) => ctx.db.patch(id, { createdAt: Date.now() - 6 * 86_400_000 }));
    const automation = (internal as any).emailAutomation;
    expect((await t.mutation(automation.queueMissingLandlordEmailReminders, {})).queued).toBe(1);
    expect((await t.mutation(automation.queueMissingLandlordEmailReminders, {})).queued).toBe(0);
    const reminders = (await t.run((ctx) => ctx.db.query('emailDeliveries').collect()))
      .filter((delivery) => delivery.template === 'landlord_email_reminder');
    expect(reminders).toHaveLength(2);
  });
});
