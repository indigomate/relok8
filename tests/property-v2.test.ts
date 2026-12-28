import { describe, expect, test } from 'vitest';
import { convexTest } from 'convex-test';
import schema from '../convex/schema';
import { api, internal } from '../convex/_generated/api';
import { housingTerms, housingTermsVersion } from '../convex/lib/listingTerms';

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
    expect(await stranger.query((api as any).propertiesV2.getPublicListingsCatalog, {})).toHaveLength(1);
    await t.run(ctx => ctx.db.patch(migrated.propertyId, { status: 'conflict' }));
    expect(await stranger.query((api as any).propertiesV2.getPublicListingsCatalog, {})).toHaveLength(0);
    await expect(stranger.query((api as any).propertiesV2.getPublicListing, { listingId: migrated.listingId })).rejects.toThrow('Listing unavailable');
  });
});

describe('Property DNA live dual-write & Relok8 OS isolation', () => {
  test('syncs lease lifecycle, rolls over tenancy on takeover, and isolates departing tenant documents', async () => {
    const t = convexTest(schema, modules);
    const departing = t.withIdentity({ ...identity('departing'), name: 'Departing' });
    const incoming = t.withIdentity({ ...identity('incoming'), name: 'Incoming' });
    const landlord = t.withIdentity({ ...identity('landlord'), name: 'Landlord' });

    const leaseId = await departing.mutation(api.leases.create, {
      ...listing,
      images: [],
      landlordContactEmail: 'landlord@example.test',
      landlordContactPhone: '+48123456789',
    });

    // Live write immediately creates Property DNA + active tenant tenancy
    const departingWorkspace = await departing.query((api as any).propertiesV2.getWorkspaceOverview, { role: 'tenant' });
    expect(departingWorkspace).toHaveLength(1);
    const propertyId = departingWorkspace[0].property._id;
    const originalTenancyId = departingWorkspace[0].tenancies[0]._id;
    expect(departingWorkspace[0].tenancies[0].status).toBe('current');

    // Departing tenant attaches a tenant_only document to their tenancy
    await departing.mutation((api as any).propertiesV2.addPropertyDocument, {
      propertyId,
      tenancyId: originalTenancyId,
      kind: 'receipt',
      title: 'Private departing deposit receipt',
      notes: 'Personal IBAN details',
      visibility: 'tenant_only',
    });

    // Connect landlord via invitation
    const { token } = await departing.mutation(api.domain.write, {
      operation: 'invitation',
      input: { placeId: leaseId, email: 'landlord@example.test', role: 'landlord', scheduleDelivery: false },
    });
    await landlord.mutation((internal as any).domain.acceptInvitationInternal, {
      token,
      subject: 'landlord',
      email: 'landlord@example.test',
    });

    // Incoming requests takeover -> Landlord approves -> All 3 confirm handover
    const applicationId = await incoming.mutation(api.workflow.request, {
      listingId: leaseId,
      message: 'Would like to take over from January.',
      termsAccepted: true,
      termsVersion: housingTermsVersion(housingTerms((await t.query(api.leases.getById, { id: leaseId }))!)),
    });
    await landlord.mutation(api.workflow.decide, {
      applicationId,
      decision: 'approved',
      reason: 'Approved for cesja',
    });
    for (const step of ['documents', 'deposit', 'keys'] as const) {
      for (const client of [departing, landlord, incoming]) {
        await client.mutation(api.workflow.confirm, {
          applicationId,
          step,
          confirmed: true,
        });
      }
    }

    // Incoming now sees their new 'current' tenancy, NOT the departing tenant's tenancy or private document
    const incomingWorkspace = await incoming.query((api as any).propertiesV2.getWorkspaceOverview, { role: 'tenant' });
    expect(incomingWorkspace).toHaveLength(1);
    expect(incomingWorkspace[0].tenancies).toHaveLength(1);
    expect(incomingWorkspace[0].tenancies[0].status).toBe('current');
    expect(incomingWorkspace[0].tenancies[0]._id).not.toBe(originalTenancyId);
    expect(incomingWorkspace[0].documents).toHaveLength(0);

    // Incoming can submit maintenance ticket, landlord resolves it & schedules ledger obligation
    const ticketId = await incoming.mutation((api as any).propertiesV2.createMaintenanceRequest, {
      propertyId,
      tenancyId: incomingWorkspace[0].tenancies[0]._id,
      title: 'Radiator valve check',
      description: 'Living room radiator needs bleeding',
      category: 'heating',
      priority: 'medium',
    });
    await expect(
      incoming.mutation((api as any).propertiesV2.updateMaintenanceStatus, { requestId: ticketId, status: 'resolved' }),
    ).rejects.toThrow('Forbidden');
    await landlord.mutation((api as any).propertiesV2.updateMaintenanceStatus, {
      requestId: ticketId,
      status: 'resolved',
      resolutionNotes: 'Valve bled and tested',
    });

    await expect(
      incoming.mutation((api as any).propertiesV2.recordRentScheduleEntry, {
        propertyId,
        kind: 'rent',
        amountPLN: 800,
        description: 'Monthly rent',
      }),
    ).rejects.toThrow('Forbidden');

    const ledgerId = await landlord.mutation((api as any).propertiesV2.recordRentScheduleEntry, {
      propertyId,
      tenancyId: incomingWorkspace[0].tenancies[0]._id,
      kind: 'rent',
      amountPLN: 800,
      dueDate: '2027-02-01',
      description: 'February rent',
    });
    const ledgerRow = await t.run((ctx) => ctx.db.get(ledgerId));
    expect(ledgerRow).toMatchObject({ amountMinor: 80000, currency: 'PLN', status: 'awaiting_provider' });
  });

  test('recognizes V2 landlords in payment readiness while keeping checkout disabled', async () => {
    const t = convexTest(schema, modules);
    const v2Landlord = t.withIdentity(identity('v2-landlord'));
    const stranger = t.withIdentity(identity('stranger'));

    await v2Landlord.mutation(api.profiles.startLandlordWorkspace, {});
    await v2Landlord.mutation((api as any).propertiesV2.createProperty, {
      kind: 'apartment',
      city: 'Lublin',
      title: 'Krakowskie Przedmiescie Unit',
      addressLine1: 'Krakowskie Przedmiescie 40',
    });

    await expect(
      stranger.query(api.payments.getLandlordPaymentReadiness, {}),
    ).rejects.toThrow('No authorized landlord property');

    expect(await v2Landlord.query(api.payments.getLandlordPaymentReadiness, {})).toMatchObject({
      currency: 'PLN',
      checkoutEnabled: false,
      bankAccountConnectionEnabled: false,
      payoutsEnabled: false,
      status: 'AWAITING_PAYMENT_PROVIDER',
    });
  });
});

