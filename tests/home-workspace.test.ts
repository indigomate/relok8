import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { convexTest } from 'convex-test';
import schema from '../convex/schema';
import { api, internal } from '../convex/_generated/api';

const modules = import.meta.glob('../convex/**/*.{ts,js}');
const identity = (subject: string) => ({ subject, issuer: 'https://clerk.example.test' });
const now = Date.parse('2026-12-26T12:00:00Z');

async function setup({ mapped = true, occupancy = 'vacant', landlord = true } = {}) {
  const t = convexTest(schema, modules);
  const owner = t.withIdentity(identity('owner'));
  const id = await t.run(ctx => ctx.db.insert('leases', {
    title: 'Private room in Lublin', address: 'Test Street 8', city: 'Lublin',
    monthlyRent: 800, deposit: 800, roomType: 'Private room', areaM2: 18,
    moveInDate: '2026-12-31', leaseEndDate: '2027-01-01',
    occupancyStatus: occupancy as 'occupied' | 'vacant',
    images: [], amenities: [], ownerId: 'owner',
    ...(landlord ? { landlordUserId: 'landlord' } : {}),
    isLocked: false, status: 'AVAILABLE', createdAt: now,
  }));
  if (mapped) await t.mutation((internal as any).propertyMigration.backfillLease, { leaseId: id });
  return { t, owner, id };
}

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(now); });
afterEach(() => vi.useRealTimers());

describe('Current occupant workspace recovery', () => {
  test('corrects vacant occupancy before the takeover date and restores the same tenancy atomically', async () => {
    const { t, owner, id } = await setup();
    const [before] = await t.run(ctx => ctx.db.query('tenancies').collect());
    expect(await owner.query(api.leases.myHome, {})).toMatchObject({
      occupancyStatus: 'vacant', workspaceAvailable: false, workspaceCanPrepare: true,
    });
    await expect(owner.mutation(api.leases.prepareMyWorkspace, {})).rejects.toThrow('Confirm');
    await owner.mutation(api.leases.prepareMyWorkspace, { confirmOccupied: true });
    expect(await owner.query(api.leases.myHome, {})).toMatchObject({
      id, occupancyStatus: 'occupied', workspaceAvailable: true, permission: false,
      moveInDate: '2026-12-31', leaseEndDate: '2027-01-01',
    });
    const [workspace] = await owner.query((api as any).propertiesV2.getWorkspaceOverview, { role: 'tenant' });
    expect(workspace.tenancies).toHaveLength(1);
    expect(workspace.tenancies[0]).toMatchObject({ _id: before._id, status: 'current' });
    const repair = await owner.mutation((api as any).propertiesV2.createMaintenanceRequest, {
      propertyId: workspace.property._id, tenancyId: before._id,
      title: 'Leaking tap', description: 'Kitchen tap needs a repair.', category: 'plumbing', priority: 'medium',
    });
    expect(repair).toBeTruthy();
    const landlordWorkspace = await t.withIdentity(identity('landlord'))
      .query((api as any).propertiesV2.getWorkspaceOverview, { role: 'landlord' });
    expect(landlordWorkspace[0].tenancies[0]._id).toBe(before._id);
    await owner.mutation(api.leases.prepareMyWorkspace, { confirmOccupied: true });
    expect(await t.run(ctx => ctx.db.query('tenancies').collect())).toHaveLength(1);
    const audit = await t.run(ctx => ctx.db.query('auditEvents').collect());
    expect(audit.filter(event => event.action === 'current_occupancy_corrected')).toHaveLength(1);
  });

  test('the existing manual occupancy edit restores the workspace too', async () => {
    const { owner, id } = await setup();
    await owner.mutation(api.domain.write, {
      operation: 'updatePlace', input: { placeId: id, updates: { occupancyStatus: 'occupied' } },
    });
    expect(await owner.query(api.leases.myHome, {})).toMatchObject({ occupancyStatus: 'occupied', workspaceAvailable: true });
  });

  test('an unmigrated occupied home can prepare its workspace without duplicate records', async () => {
    const { t, owner } = await setup({ mapped: false, occupancy: 'occupied' });
    expect(await owner.query(api.leases.myHome, {})).toMatchObject({ workspaceAvailable: false, workspaceCanPrepare: true });
    await owner.mutation(api.leases.prepareMyWorkspace, {});
    await owner.mutation(api.leases.prepareMyWorkspace, {});
    expect(await owner.query(api.leases.myHome, {})).toMatchObject({ workspaceAvailable: true });
    for (const table of ['properties', 'tenancies', 'propertyListings', 'legacyEntityMappings'] as const) {
      expect(await t.run(ctx => ctx.db.query(table).collect())).toHaveLength(1);
    }
  });

  test('occupancy can be corrected without fabricating a landlord connection or advertising approval', async () => {
    const { owner } = await setup({ landlord: false });
    await owner.mutation(api.leases.prepareMyWorkspace, { confirmOccupied: true });
    expect(await owner.query(api.leases.myHome, {})).toMatchObject({
      occupancyStatus: 'occupied', landlordConnected: false, workspaceAvailable: false, permission: false,
    });
  });

  test('guests, applicants and landlords cannot claim the original tenant workspace', async () => {
    const { t, id } = await setup();
    await expect(t.mutation(api.leases.prepareMyWorkspace, { confirmOccupied: true })).rejects.toThrow('Authentication');
    for (const user of ['stranger', 'applicant', 'landlord']) {
      const actor = t.withIdentity(identity(user));
      await expect(actor.mutation(api.leases.prepareMyWorkspace, { confirmOccupied: true })).rejects.toThrow('Only');
      expect(await actor.query((api as any).propertiesV2.getWorkspaceOverview, { role: 'tenant' })).toEqual([]);
    }
    expect((await t.run(ctx => ctx.db.get(id)))?.occupancyStatus).toBe('vacant');
  });

  test.each(['TRANSFERRED', 'LEASED'] as const)('does not reopen a %s home for its former tenant', async status => {
    const { t, owner, id } = await setup();
    await t.run(ctx => ctx.db.patch(id, { status }));
    await expect(owner.mutation(api.leases.prepareMyWorkspace, { confirmOccupied: true })).rejects.toThrow();
    expect((await t.run(ctx => ctx.db.get(id)))?.occupancyStatus).toBe('vacant');
  });

  test.each(['revoked', 'ended', 'archived', 'expired'] as const)('preserves %s access boundaries', async reason => {
    const { t, owner, id } = await setup();
    await t.run(async ctx => {
      if (reason === 'revoked') {
        const [rel] = await ctx.db.query('propertyRelationships').collect();
        await ctx.db.patch(rel._id, { revokedAt: now + 1, updatedAt: now + 1 });
      } else if (reason === 'ended') {
        const [tenancy] = await ctx.db.query('tenancies').collect();
        await ctx.db.patch(tenancy._id, { updatedAt: now + 1 });
      } else if (reason === 'archived') {
        const [property] = await ctx.db.query('properties').collect();
        await ctx.db.patch(property._id, { status: 'archived' });
      } else await ctx.db.patch(id, { leaseEndDate: '2026-12-25' });
    });
    expect(await owner.query(api.leases.myHome, {})).toMatchObject({ workspaceCanPrepare: false, workspaceAvailable: false });
    await expect(owner.mutation(api.leases.prepareMyWorkspace, { confirmOccupied: true })).rejects.toThrow('needs review');
    expect((await t.run(ctx => ctx.db.get(id)))?.occupancyStatus).toBe('vacant');
  });
});
