import type { Id } from '../convex/_generated/dataModel';
import { describe, expect, test } from 'vitest';
import { convexTest } from 'convex-test';
import schema from '../convex/schema';
import { api, internal } from '../convex/_generated/api';
import { authReturnPath, safeReturnPath } from '../src/utils/authFlow';
import { parseRoute } from '../src/utils/router';
const modules = import.meta.glob('../convex/**/*.{ts,js}');
const identity = (subject: string) => ({ subject, issuer: 'https://clerk.example.test', email: subject + '@example.test', emailVerified: true });
const v2 = (api as any).propertiesV2;
async function setup(dual = false) {
  const t = convexTest(schema, modules);
  const tenant = t.withIdentity(identity('tenant'));
  const landlord = t.withIdentity(identity(dual ? 'tenant' : 'landlord'));
  const leaseId = await t.run(ctx => ctx.db.insert('leases', {
    title: 'Private room', address: 'Test Street 1', city: 'Lublin', monthlyRent: 800, deposit: 800,
    roomType: 'Private room', areaM2: 18, moveInDate: '2031-01-01', leaseEndDate: '2032-12-31',
    occupancyStatus: 'occupied', images: [], amenities: [], ownerId: 'tenant',
    landlordUserId: dual ? 'tenant' : 'landlord', isLocked: false, status: 'AVAILABLE', createdAt: Date.now(),
  }));
  await t.mutation((internal as any).propertyMigration.backfillLease, { leaseId });
  const [workspace] = await tenant.query(v2.getWorkspaceOverview, { role: 'tenant' });
  return { t, tenant, landlord, leaseId, propertyId: workspace.property._id, tenancyId: workspace.tenancies[0]._id };
}
const document = (propertyId: any, tenancyId: any, visibility: 'tenant_only' | 'landlord_only' | 'tenancy_parties', workspaceRole: 'tenant' | 'landlord') => ({ propertyId, tenancyId, kind: 'receipt', title: visibility, visibility, workspaceRole });
const overview = (client: any, role: string) => client.query(v2.getWorkspaceOverview, { role });
const alerts = (client: any, workspaceRole?: string) => client.query(api.domain.read, { operation: 'notifications', input: { workspaceRole } });

describe('Tenant and landlord workflow boundaries', () => {
  test('dedicated landlord auth preserves invitations and rejects return loops', () => {
    expect(authReturnPath('/landlord/sign-in', '?invite=abc')).toBe('/landlord?invite=abc');
    expect(authReturnPath('/pl/landlord/sign-up', '')).toBe('/pl/landlord');
    expect(authReturnPath('/landlord/sign-in', '?return_to=https://evil.test')).toBe('/landlord');
    expect(safeReturnPath('/landlord/sign-in', '/landlord')).toBe('/landlord');
    expect(parseRoute('/landlord/sign-in', '', '', 'relok8.online').type).toBe('sign-in');
    expect(parseRoute('/pl/landlord/sign-up', '', '', 'relok8.online').type).toBe('sign-up');
  });
  test('test account can discover both funnels without receiving property permissions', async () => {
    const { t, propertyId } = await setup();
    const tester = t.withIdentity({ ...identity('tester'), email: 'judymissi@gmail.com' });
    expect(await tester.query(api.workflow.workspaceAccess, {})).toMatchObject({ tenant: true, landlord: true, canSwitch: true, testAccount: true });
    expect(await overview(tester, 'landlord')).toEqual([]);
    expect(await overview(tester, 'tenant')).toEqual([]);
    await expect(tester.query(v2.getPrivate, { propertyId })).rejects.toThrow('Forbidden');
    const spoof = t.withIdentity({ ...identity('spoof'), email: 'judymissi@gmail.com', emailVerified: false });
    await spoof.mutation(api.profiles.upsertProfile, { userId: 'spoof', email: 'judymissi@gmail.com', role: 'landlord', isVerified: true });
    expect(await spoof.query(api.workflow.workspaceAccess, {})).toMatchObject({ landlord: false, testAccount: false });
  });
  test('verified server contact supports Clerk tokens without an email claim and clears on change', async () => {
    const t = convexTest(schema, modules);
    const { rememberEmailContact } = await import('../convex/lib/emailContacts');
    await t.run(ctx => rememberEmailContact(ctx, { subject: 'tester', email: 'judymissi@gmail.com', emailVerified: true }));
    const tester = t.withIdentity({ subject: 'tester', issuer: 'https://clerk.example.test' });
    expect(await tester.query(api.workflow.workspaceAccess, {})).toMatchObject({ testAccount: true });
    await t.run(ctx => rememberEmailContact(ctx, { subject: 'tester', email: 'changed@example.test', emailVerified: true }));
    expect(await tester.query(api.workflow.workspaceAccess, {})).toMatchObject({ testAccount: false });
  });
  test('native landlord properties are discoverable without a legacy tenant listing', async () => {
    const t = convexTest(schema, modules);
    const client = t.withIdentity(identity('landlord'));
    await client.mutation(v2.createProperty, { kind: 'apartment', title: 'Flat', city: 'Lublin', addressLine1: 'Test 3' });
    expect(await client.query(api.workflow.workspaceAccess, {})).toMatchObject({ landlord: true, tenant: false, testAccount: false });
    expect(await overview(client, 'tenant')).toEqual([]);
  });
  test('dual role keeps both tenancy parties and separates private documents in each view', async () => {
    const { t, tenant, landlord, propertyId, tenancyId } = await setup(true);
    const { bindVerifiedLandlordToProperty } = await import('../convex/lib/propertyWrite');
    await t.run(async ctx => { const lease = (await ctx.db.query('leases').collect())[0]; await bindVerifiedLandlordToProperty(ctx, lease, 'tenant'); });
    const parties = await t.run(ctx => ctx.db.query('tenancyParties').collect());
    expect(parties.map(p => p.role).sort()).toEqual(['landlord', 'tenant']);
    expect((await landlord.query(api.workflow.activity, { workspace: 'properties' }))[0]).toMatchObject({ owner: false, landlord: true });
    expect((await tenant.query(api.workflow.activity, { workspace: 'tenant' }))[0]).toMatchObject({ owner: true, landlord: false });
    await tenant.mutation(v2.addPropertyDocument, document(propertyId, tenancyId, 'tenant_only', 'tenant'));
    await landlord.mutation(v2.addPropertyDocument, document(propertyId, tenancyId, 'landlord_only', 'landlord'));
    expect((await overview(tenant, 'tenant'))[0].documents.map((d: any) => d.title)).toEqual(['tenant_only']);
    expect((await overview(landlord, 'landlord'))[0].documents.map((d: any) => d.title)).toEqual(['landlord_only']);
    await expect(tenant.mutation(v2.addPropertyDocument, document(propertyId, tenancyId, 'landlord_only', 'tenant'))).rejects.toThrow('Forbidden');
    const ticketId = await tenant.mutation(v2.createMaintenanceRequest, { propertyId, tenancyId, workspaceRole: 'tenant', title: 'Tap', description: 'Leaking', category: 'plumbing', priority: 'medium' });
    await landlord.mutation(v2.updateMaintenanceStatus, { requestId: ticketId, status: 'resolved' });
    await landlord.mutation(v2.updateMaintenanceStatus, { requestId: ticketId, status: 'open' });
    expect((await t.run(ctx => ctx.db.get(ticketId as Id<'maintenanceRequests'>)))?.resolvedAt).toBeUndefined();
  });
  test('private documents never notify the other role; shared alerts deep-link and revoke with access', async () => {
    const { t, tenant, landlord, propertyId, tenancyId } = await setup();
    await tenant.mutation(v2.addPropertyDocument, document(propertyId, tenancyId, 'tenant_only', 'tenant'));
    await landlord.mutation(v2.addPropertyDocument, document(propertyId, tenancyId, 'landlord_only', 'landlord'));
    expect(await alerts(tenant)).toEqual([]);
    expect(await alerts(landlord)).toEqual([]);
    await tenant.mutation(v2.addPropertyDocument, document(propertyId, tenancyId, 'tenancy_parties', 'tenant'));
    const [savedAlert] = await alerts(landlord, 'landlord');
    expect(await alerts(landlord, 'tenant')).toEqual([]);
    expect(await alerts(landlord, 'landlord')).toEqual([expect.objectContaining({ workspaceRole: 'landlord', actionUrl: expect.stringContaining('/os?role=landlord&from=place&property=') })]);
    await t.run(async ctx => { const rel = (await ctx.db.query('propertyRelationships').collect()).find(r => r.userId === 'landlord')!; await ctx.db.patch(rel._id, { revokedAt: Date.now() }); });
    expect(await alerts(landlord)).toEqual([]);
    expect(await overview(landlord, 'landlord')).toEqual([]);
    for (const operation of ['hideNotification', 'restoreNotification', 'markRead']) {
      await expect(landlord.mutation(api.domain.write, { operation, input: { id: savedAlert.id } })).rejects.toThrow('Forbidden');
    }
  });
  test('unscoped legacy tenant-only documents stay with the uploader', async () => {
    const { t, tenant, propertyId } = await setup();
    await t.run(ctx => ctx.db.insert('propertyDocuments', { propertyId, uploadedByUserId: 'previous-resident', kind: 'receipt', title: 'Private old receipt', visibility: 'tenant_only', createdAt: Date.now() }));
    expect((await overview(tenant, 'tenant'))[0].documents).toEqual([]);
    await expect(tenant.mutation(v2.addPropertyDocument, { propertyId, kind: 'receipt', title: 'Missing tenancy', visibility: 'tenant_only', workspaceRole: 'tenant' })).rejects.toThrow('tenancy');
  });
  test('organization viewers stay out of tenant funnel and private tenant records', async () => {
    const { t, tenant, landlord, propertyId, tenancyId } = await setup();
    await tenant.mutation(v2.addPropertyDocument, document(propertyId, tenancyId, 'tenant_only', 'tenant'));
    const organizationId = await landlord.mutation((api as any).organizations.create, { name: 'Portfolio', countryCode: 'PL' });
    await landlord.mutation((api as any).organizations.addMember, { organizationId, userId: 'user_viewer', role: 'viewer' });
    await t.run(ctx => ctx.db.patch(propertyId, { organizationId }));
    const viewer = t.withIdentity(identity('user_viewer'));
    expect(await overview(viewer, 'tenant')).toEqual([]);
    expect((await overview(viewer, 'landlord'))[0]).toMatchObject({ tenancies: [], documents: [], ledgerEntries: [], maintenance: [] });
    await expect(viewer.mutation(v2.addPropertyDocument, document(propertyId, tenancyId, 'tenant_only', 'tenant'))).rejects.toThrow('Forbidden');
  });
  test('ledger retries are idempotent and cannot reuse a key for another property or amount', async () => {
    const { t, tenant, landlord, propertyId, tenancyId } = await setup();
    const payload = { propertyId, tenancyId, kind: 'rent', amountPLN: 800.25, dueDate: '2031-02-01', description: 'February rent', idempotencyKey: 'same-request' };
    const id = await landlord.mutation(v2.recordRentScheduleEntry, payload);
    expect(await landlord.mutation(v2.recordRentScheduleEntry, payload)).toBe(id);
    expect(await t.run(ctx => ctx.db.get(id))).toMatchObject({ payerUserId: 'tenant', recipientUserId: 'landlord', amountMinor: 80025 });
    expect((await overview(tenant, 'tenant'))[0].ledgerEntries).toHaveLength(1);
    await expect(landlord.mutation(v2.recordRentScheduleEntry, { ...payload, amountPLN: 5 })).rejects.toThrow('different entry');
    const second = await landlord.mutation(v2.createProperty, { kind: 'apartment', title: 'Other', city: 'Lublin', addressLine1: 'Test 2' });
    await expect(landlord.mutation(v2.recordRentScheduleEntry, { ...payload, propertyId: second, tenancyId: undefined })).rejects.toThrow('different entry');
    await expect(landlord.mutation(v2.recordRentScheduleEntry, { ...payload, dueDate: '2031-02-30' })).rejects.toThrow('Invalid due date');
    await expect(tenant.mutation(v2.recordRentScheduleEntry, payload)).rejects.toThrow('Forbidden');
  });
  test('expired tenancy parties cannot create new maintenance records', async () => {
    const { t, tenant, propertyId, tenancyId } = await setup();
    await t.run(async ctx => { const party = (await ctx.db.query('tenancyParties').collect()).find(p => p.role === 'tenant')!; await ctx.db.patch(party._id, { validTo: Date.now() - 1 }); });
    await expect(tenant.mutation(v2.createMaintenanceRequest, { propertyId, tenancyId, title: 'Tap', description: 'Leaking', category: 'plumbing', priority: 'medium' })).rejects.toThrow('Forbidden');
  });
});
