import { describe, expect, test } from 'vitest';
import { convexTest } from 'convex-test';
import schema from '../convex/schema';
import { api, internal } from '../convex/_generated/api';

const modules = import.meta.glob('../convex/**/*.{ts,js}');
const identity = (subject: string) => ({
  subject,
  issuer: 'https://clerk.example.test',
  email: `${subject}@example.test`,
  emailVerified: true,
});
const listing = {
  title: 'Private room in Lublin',
  address: 'Test Street 8/4',
  city: 'Lublin',
  monthlyRent: 800,
  deposit: 800,
  roomType: 'Private room',
  areaM2: 18,
  moveInDate: '2027-01-01',
  leaseEndDate: '2027-12-31',
  images: ['https://images.example.test/room.webp'],
  amenities: [],
};

function insertLegacyLease(t: ReturnType<typeof convexTest>, ownerId: string, overrides: Record<string, unknown> = {}) {
  return t.run((ctx) => ctx.db.insert('leases', {
    ...listing,
    ownerId,
    occupancyStatus: 'occupied',
    isLocked: false,
    status: 'AVAILABLE',
    createdAt: Date.now(),
    ...overrides,
  }));
}

describe('Property V2 additive migration', () => {
  test('runs resumable dry-run and write batches without duplicate Property DNA records', async () => {
    const t = convexTest(schema, modules);
    const firstLease = await insertLegacyLease(t, 'batch-owner-1');
    const secondLease = await insertLegacyLease(t, 'batch-owner-2', { address: 'Different Street 12/3' });

    const dryFirst = await t.mutation((internal as any).propertyMigration.backfillBatch, {
      migrationKey: 'property-dna-v1-dry-run',
      version: 1,
      mode: 'dry_run',
      batchSize: 1,
    });
    expect(dryFirst).toMatchObject({ status: 'running', processed: 1, batchProcessed: 1, hasMore: true });
    expect(await t.run((ctx) => ctx.db.query('properties').collect())).toHaveLength(0);

    const drySecond = await t.mutation((internal as any).propertyMigration.backfillBatch, {
      migrationKey: 'property-dna-v1-dry-run',
      version: 1,
      mode: 'dry_run',
      batchSize: 1,
    });
    expect(drySecond).toMatchObject({ status: 'running', processed: 2, batchProcessed: 1, hasMore: true });
    const dryFinal = await t.mutation((internal as any).propertyMigration.backfillBatch, {
      migrationKey: 'property-dna-v1-dry-run',
      version: 1,
      mode: 'dry_run',
      batchSize: 1,
    });
    expect(dryFinal).toMatchObject({ status: 'completed', processed: 2, batchProcessed: 0, hasMore: false });
    expect(await t.run((ctx) => ctx.db.query('properties').collect())).toHaveLength(0);

    const writeFirst = await t.mutation((internal as any).propertyMigration.backfillBatch, {
      migrationKey: 'property-dna-v1-write',
      version: 1,
      mode: 'write',
      batchSize: 1,
    });
    expect(writeFirst).toMatchObject({ status: 'running', processed: 1, created: 1, hasMore: true });

    const writeSecond = await t.mutation((internal as any).propertyMigration.backfillBatch, {
      migrationKey: 'property-dna-v1-write',
      version: 1,
      mode: 'write',
      batchSize: 1,
    });
    expect(writeSecond).toMatchObject({ status: 'running', processed: 2, created: 1, hasMore: true });
    const writeFinal = await t.mutation((internal as any).propertyMigration.backfillBatch, {
      migrationKey: 'property-dna-v1-write',
      version: 1,
      mode: 'write',
      batchSize: 1,
    });
    expect(writeFinal).toMatchObject({ status: 'completed', processed: 2, created: 0, hasMore: false });
    expect(await t.run((ctx) => ctx.db.query('properties').collect())).toHaveLength(2);
    expect(await t.mutation((internal as any).propertyMigration.backfillBatch, {
      migrationKey: 'property-dna-v1-write',
      version: 1,
      mode: 'write',
      batchSize: 1,
    })).toMatchObject({ alreadyCompleted: true, processed: 2 });
    expect(await t.run((ctx) => ctx.db.query('legacyEntityMappings').collect())).toHaveLength(2);
    expect(await t.query((internal as any).propertyMigration.reconcileLease, { leaseId: firstLease })).toMatchObject({ mapped: true, differences: [] });
    expect(await t.query((internal as any).propertyMigration.reconcileLease, { leaseId: secondLease })).toMatchObject({ mapped: true, differences: [] });
  });

  test('new lease creation atomically dual-writes permanent property, tenancy, listing, mapping, and audit records', async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity(identity('new-owner'));
    const leaseId = await owner.mutation(api.leases.create, {
      ...listing,
      images: [],
      landlordContactPhone: '+48123456789',
      landlordEmailPending: true,
    });

    const lease = await t.run((ctx) => ctx.db.get(leaseId));
    const properties = await t.run((ctx) => ctx.db.query('properties').collect());
    const tenancies = await t.run((ctx) => ctx.db.query('tenancies').collect());
    const propertyListings = await t.run((ctx) => ctx.db.query('propertyListings').collect());
    const relationships = await t.run((ctx) => ctx.db.query('propertyRelationships').collect());
    const mappings = await t.run((ctx) => ctx.db.query('legacyEntityMappings').collect());
    const events = await t.run((ctx) => ctx.db.query('auditEvents').collect());

    expect(lease).toBeTruthy();
    expect(properties).toHaveLength(1);
    expect(properties[0]).toMatchObject({
      kind: 'rental_unit',
      city: listing.city,
      addressLine1: listing.address,
      status: 'active',
      legacyLeaseId: leaseId,
    });
    expect(tenancies).toHaveLength(1);
    expect(tenancies[0]).toMatchObject({
      propertyId: properties[0]._id,
      status: 'current',
      rentMinor: 80000,
      depositMinor: 80000,
      currency: 'PLN',
    });
    expect(propertyListings).toHaveLength(1);
    expect(propertyListings[0]).toMatchObject({
      propertyId: properties[0]._id,
      tenancyId: tenancies[0]._id,
      status: 'published',
      title: listing.title,
    });
    expect(relationships).toHaveLength(1);
    expect(relationships[0]).toMatchObject({
      userId: 'new-owner',
      relationshipType: 'tenant',
      status: 'active',
    });
    expect(mappings).toHaveLength(1);
    expect(events).toHaveLength(1);
  });

  test('previews, backfills, reconciles, and reruns idempotently', async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity(identity('owner'));
    const leaseId = await insertLegacyLease(t, 'owner');

    const preview = await t.query((internal as any).propertyMigration.previewLease, { leaseId });
    expect(preview).toMatchObject({
      alreadyMapped: false,
      proposed: { kind: 'rental_unit', rentMinor: 80000, depositMinor: 80000, listingStatus: 'published' },
      warnings: [],
    });

    const first = await t.mutation((internal as any).propertyMigration.backfillLease, { leaseId });
    expect(first).toMatchObject({ created: true, status: 'mapped', warnings: [] });
    const second = await t.mutation((internal as any).propertyMigration.backfillLease, { leaseId });
    expect(second).toMatchObject({ created: false, propertyId: String(first.propertyId), status: 'mapped' });
    expect(await t.query((internal as any).propertyMigration.reconcileLease, { leaseId })).toMatchObject({ mapped: true, differences: [] });

    expect(await t.run((ctx) => ctx.db.query('properties').collect())).toHaveLength(1);
    expect(await t.run((ctx) => ctx.db.query('tenancies').collect())).toHaveLength(1);
    expect(await t.run((ctx) => ctx.db.query('propertyListings').collect())).toHaveLength(1);
    expect(await t.run((ctx) => ctx.db.query('legacyEntityMappings').collect())).toHaveLength(1);
    expect(await t.run((ctx) => ctx.db.query('auditEvents').collect())).toHaveLength(1);
  });

  test('keeps matching addresses separate and marks them for review', async () => {
    const t = convexTest(schema, modules);
    const firstLease = await insertLegacyLease(t, 'first-owner');
    const secondLease = await insertLegacyLease(t, 'second-owner', { title: 'Another room at the same address' });
    await t.mutation((internal as any).propertyMigration.backfillLease, { leaseId: firstLease });
    const second = await t.mutation((internal as any).propertyMigration.backfillLease, { leaseId: secondLease });
    expect(second).toMatchObject({ created: true, status: 'needs_review' });
    expect(second.warnings).toContain('possible_duplicate_address');
    const properties = await t.run((ctx) => ctx.db.query('properties').collect());
    expect(properties).toHaveLength(2);
    expect(properties.find((property) => property._id === second.propertyId)?.status).toBe('conflict');
  });

  test('flags an email-only landlord without granting a relationship', async () => {
    const t = convexTest(schema, modules);
    const leaseId = await t.run((ctx) => ctx.db.insert('leases', {
      ...listing,
      ownerId: 'owner',
      occupancyStatus: 'occupied',
      landlordContactEmail: 'landlord@example.test',
      isLocked: false,
      status: 'AVAILABLE',
      amenities: [],
      createdAt: Date.now(),
    }));
    const result = await t.mutation((internal as any).propertyMigration.backfillLease, { leaseId });
    expect(result.status).toBe('needs_review');
    expect(result.warnings).toContain('unbound_landlord_email');
    const relationships = await t.run((ctx) => ctx.db.query('propertyRelationships').collect());
    expect(relationships).toHaveLength(1);
    expect(relationships[0]).toMatchObject({ userId: 'owner', relationshipType: 'tenant' });
  });
});

describe('Property V2 permissions and public projection', () => {
  test('allows the active tenant, denies another account, and redacts the public listing', async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity(identity('owner'));
    const stranger = t.withIdentity(identity('stranger'));
    const leaseId = await insertLegacyLease(t, 'owner');
    const migrated = await t.mutation((internal as any).propertyMigration.backfillLease, { leaseId });

    expect(await owner.query((api as any).propertiesV2.getPrivate, { propertyId: migrated.propertyId })).toMatchObject({
      addressLine1: listing.address,
      city: listing.city,
    });
    await expect(stranger.query((api as any).propertiesV2.getPrivate, { propertyId: migrated.propertyId })).rejects.toThrow('Forbidden');

    const publicListing = await stranger.query((api as any).propertiesV2.getPublicListing, { listingId: migrated.listingId });
    expect(publicListing).toMatchObject({ title: listing.title, city: listing.city, rentMinor: 80000, currency: 'PLN' });
    expect(publicListing).not.toHaveProperty('addressLine1');
    expect(publicListing).not.toHaveProperty('publisherUserId');
  });
});
