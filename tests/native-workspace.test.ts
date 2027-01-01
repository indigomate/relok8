import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { convexTest } from 'convex-test';
import schema from '../convex/schema';
import { api, internal } from '../convex/_generated/api';

const modules = import.meta.glob('../convex/**/*.{ts,js}');
const v2 = (api as any).propertiesV2;
const native = (api as any).nativeTenancy;
const nativeInternal = (internal as any).nativeTenancy;
const identity = (subject: string) => ({ subject, issuer: 'https://clerk.example.test', email: `${subject}@example.test`, emailVerified: true });
beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

async function setup() {
  const t = convexTest(schema, modules);
  const landlord = t.withIdentity(identity('landlord'));
  const tenant = t.withIdentity(identity('tenant'));
  const outsider = t.withIdentity(identity('outsider'));
  await landlord.mutation(api.profiles.startLandlordWorkspace, {});
  const propertyId = await landlord.mutation(v2.createProperty, { kind: 'apartment', title: 'Flat 5', city: 'Lublin', addressLine1: 'Test Street 5' });
  return { t, landlord, tenant, outsider, propertyId };
}

describe('native tenancy and private documents', () => {
  test('an invitation cannot connect a tenancy after its lease term has ended', async () => {
    vi.setSystemTime(new Date('2031-02-01T10:00:00Z'));
    const { landlord, tenant, propertyId } = await setup();
    const terms = { propertyId, tenantEmail: 'tenant@example.test', startDate: '2031-02-01', endDate: '2031-02-02', rentPLN: 800, depositPLN: 800 };
    const invitationId = await landlord.mutation(native.invite, terms);
    vi.setSystemTime(new Date('2031-02-03T10:00:00Z'));
    expect(await tenant.query(nativeInternal.mineForVerifiedEmail, { email: 'tenant@example.test', subject: 'tenant' })).toEqual([]);
    await expect(tenant.mutation(nativeInternal.acceptVerified, { invitationId, verifiedEmail: 'tenant@example.test' })).rejects.toThrow('Invitation unavailable');
    expect(await tenant.query(native.myCurrentHome, {})).toBeNull();
    await expect(landlord.mutation(native.invite, terms)).rejects.toThrow('Enter a current or future tenancy term');
  });

  test('tenant must review exact terms; one current home and separate role permissions', async () => {
    const { t, landlord, tenant, outsider, propertyId } = await setup();
    const invitationId = await landlord.mutation(native.invite, { propertyId, tenantEmail: 'tenant@example.test', startDate: '2031-02-01', endDate: '2032-02-01', rentPLN: 850.25, depositPLN: 900 });
    expect((await t.run(ctx => ctx.db.query('emailDeliveries').collect()))[0]).toMatchObject({ template: 'tenant_invitation', recipient: 'tenant@example.test', relatedId: invitationId });
    expect((await tenant.query(nativeInternal.mineForVerifiedEmail, { email: 'tenant@example.test', subject: 'tenant' }))[0]).toMatchObject({ id: invitationId, rentMinor: 85025 });
    await expect(outsider.mutation(nativeInternal.acceptVerified, { invitationId, verifiedEmail: 'tenant@example.test' })).rejects.toThrow('Forbidden');
    await expect(tenant.mutation(nativeInternal.acceptVerified, { invitationId, verifiedEmail: 'other@example.test' })).rejects.toThrow('Forbidden');
    const oldKey = process.env.CLERK_SECRET_KEY;
    const oldFetch = globalThis.fetch;
    process.env.CLERK_SECRET_KEY = 'test-secret';
    globalThis.fetch = async () => Response.json({ id: 'tenant', primary_email_address_id: 'primary', email_addresses: [{ id: 'primary', email_address: 'tenant@example.test', verification: { status: 'verified' } }] });
    try { await tenant.action(native.accept, { invitationId, confirmTerms: true }); }
    finally { globalThis.fetch = oldFetch; if (oldKey === undefined) delete process.env.CLERK_SECRET_KEY; else process.env.CLERK_SECRET_KEY = oldKey; }
    const home = await tenant.query(native.myCurrentHome, {});
    expect(home).toMatchObject({ property: { id: propertyId }, tenancy: { rentMinor: 85025 } });
    const landlordAlerts = await landlord.query(api.domain.read, { operation: 'notifications', input: { workspaceRole: 'landlord' } });
    expect(landlordAlerts).toEqual(expect.arrayContaining([expect.objectContaining({ type: 'tenancy', workspaceRole: 'landlord' })]));
    expect(await tenant.query(api.domain.read, { operation: 'notifications', input: { workspaceRole: 'tenant' } })).not.toEqual(expect.arrayContaining([expect.objectContaining({ type: 'tenancy' })]));
    expect((await tenant.query(v2.getWorkspaceOverview, { role: 'tenant' }))).toHaveLength(1);
    expect((await landlord.query(v2.getWorkspaceOverview, { role: 'tenant' }))).toHaveLength(0);
    await expect(tenant.mutation(v2.createProperty, { kind: 'apartment', title: 'Other', city: 'Lublin', addressLine1: 'Other Street 2' })).rejects.toThrow('Set up your landlord workspace');
    await tenant.mutation(api.profiles.startLandlordWorkspace, {});
    await expect(tenant.mutation(v2.createProperty, { kind: 'apartment', title: 'Other', city: 'Lublin', addressLine1: 'Other Street 2' })).resolves.toBeTruthy();
    const secondProperty = await landlord.mutation(v2.createProperty, { kind: 'apartment', title: 'Other', city: 'Lublin', addressLine1: 'Other Street 3' });
    await landlord.mutation(native.invite, { propertyId: secondProperty, tenantEmail: 'tenant@example.test', startDate: '2031-03-01', endDate: '2032-03-01', rentPLN: 700, depositPLN: 700 });
    const [second] = await tenant.query(nativeInternal.mineForVerifiedEmail, { email: 'tenant@example.test', subject: 'tenant' });
    await expect(tenant.mutation(nativeInternal.acceptVerified, { invitationId: second.id, verifiedEmail: 'tenant@example.test' })).rejects.toThrow('already have a home');
    await expect(outsider.query(v2.getPrivate, { propertyId })).rejects.toThrow('Forbidden');
  });

  test('private file claim, document access and one-use download', async () => {
    const { t, landlord, tenant, outsider, propertyId } = await setup();
    const invitationId = await landlord.mutation(native.invite, { propertyId, tenantEmail: 'tenant@example.test', startDate: '2031-02-01', endDate: '2032-02-01', rentPLN: 800, depositPLN: 800 });
    await tenant.mutation(nativeInternal.acceptVerified, { invitationId, verifiedEmail: 'tenant@example.test' });
    const tenancyId = (await tenant.query(v2.getWorkspaceOverview, { role: 'tenant' }))[0].tenancies[0]._id;
    const fileId = await t.run(ctx => ctx.storage.store(new Blob(['private'], { type: 'application/pdf' })));
    await t.run(ctx => (ctx.db as any).patch(fileId, { contentType: 'application/pdf' }));
    await landlord.mutation(v2.claimPrivateDocumentUpload, { propertyId, workspaceRole: 'landlord', storageId: fileId });
    await expect(tenant.mutation(v2.addPropertyDocument, { propertyId, tenancyId, workspaceRole: 'tenant', storageId: fileId, kind: 'receipt', title: 'Stolen file', visibility: 'tenant_only' })).rejects.toThrow('File unavailable');
    const docId = await landlord.mutation(v2.addPropertyDocument, { propertyId, workspaceRole: 'landlord', storageId: fileId, fileName: 'lease"\r\n.pdf', kind: 'lease_agreement', title: 'Lease', visibility: 'landlord_only' });
    await expect(tenant.mutation(v2.issuePrivateDocumentDownload, { documentId: docId, workspaceRole: 'tenant' })).rejects.toThrow('Forbidden');
    await expect(outsider.mutation(v2.issuePrivateDocumentDownload, { documentId: docId, workspaceRole: 'landlord' })).rejects.toThrow('Forbidden');
    const token = await landlord.mutation(v2.issuePrivateDocumentDownload, { documentId: docId, workspaceRole: 'landlord' });
    expect(await t.mutation((internal as any).propertiesV2.consumePrivateDocumentDownload, { token })).toMatchObject({ storageId: fileId, fileName: 'lease.pdf' });
    expect(await t.mutation((internal as any).propertiesV2.consumePrivateDocumentDownload, { token })).toBeNull();
    await expect(landlord.mutation(v2.addPropertyDocument, { propertyId, workspaceRole: 'landlord', storageId: fileId, kind: 'receipt', title: 'Duplicate', visibility: 'landlord_only' })).rejects.toThrow('File unavailable');
    await expect(tenant.mutation(v2.removePropertyDocument, { documentId: docId, workspaceRole: 'tenant' })).rejects.toThrow('Only the uploader');
    await landlord.mutation(v2.removePropertyDocument, { documentId: docId, workspaceRole: 'landlord' });
    expect(await t.run(ctx => ctx.storage.get(fileId))).toBeNull();
  });

  test('ownership evidence requires a private file and a separate admin review', async () => {
    const { t, landlord, tenant, propertyId } = await setup();
    await expect(landlord.mutation(v2.createProperty, { kind: 'apartment', title: 'Duplicate', city: 'Lublin', addressLine1: 'Test Street 5' })).rejects.toThrow('already has a property record');
    await expect(landlord.mutation(v2.submitVerificationRequest, { propertyId, evidenceDocumentId: 'missing' })).rejects.toThrow();
    const fileId = await t.run(ctx => ctx.storage.store(new Blob(['private'], { type: 'application/pdf' })));
    const evidenceDocumentId = await t.run(ctx => ctx.db.insert('propertyDocuments', { propertyId, uploadedByUserId: 'landlord', kind: 'other', title: 'Ownership proof', storageId: fileId, visibility: 'landlord_only', createdAt: Date.now() }));
    const requestId = await landlord.mutation(v2.submitVerificationRequest, { propertyId, evidenceDocumentId });
    await expect(landlord.mutation(v2.removePropertyDocument, { documentId: evidenceDocumentId, workspaceRole: 'landlord' })).rejects.toThrow('part of an ownership review');
    await expect(tenant.mutation(v2.reviewVerificationRequest, { requestId, approve: true, note: 'Checked record' })).rejects.toThrow('Forbidden');
    expect((await landlord.query(v2.getWorkspaceOverview, { role: 'landlord' }))[0].property.verificationStatus).toBe('pending');
    const previous = process.env.ADMIN_USER_IDS;
    process.env.ADMIN_USER_IDS = 'admin';
    try {
      const admin = t.withIdentity(identity('admin'));
      expect(await admin.query(v2.verificationReviewQueue, {})).toHaveLength(1);
      await admin.mutation(v2.reviewVerificationRequest, { requestId, approve: true, note: 'Evidence reviewed manually' });
      expect((await landlord.query(v2.getWorkspaceOverview, { role: 'landlord' }))[0].property.verificationStatus).toBe('verified');
    } finally { if (previous === undefined) delete process.env.ADMIN_USER_IDS; else process.env.ADMIN_USER_IDS = previous; }
  });

  test('a revoked ownership claimant cannot receive approval', async () => {
    const { t, landlord, propertyId } = await setup();
    const fileId = await t.run(ctx => ctx.storage.store(new Blob(['private'], { type: 'application/pdf' })));
    const evidenceDocumentId = await t.run(ctx => ctx.db.insert('propertyDocuments', { propertyId, uploadedByUserId: 'landlord', kind: 'other', title: 'Ownership proof', storageId: fileId, visibility: 'landlord_only', createdAt: Date.now() }));
    const requestId = await landlord.mutation(v2.submitVerificationRequest, { propertyId, evidenceDocumentId });
    await t.run(async ctx => { const [relationship] = await ctx.db.query('propertyRelationships').withIndex('by_property', q => q.eq('propertyId', propertyId)).collect(); await ctx.db.patch(relationship._id, { status: 'revoked', revokedAt: Date.now() }); });
    const previous = process.env.ADMIN_USER_IDS;
    process.env.ADMIN_USER_IDS = 'admin';
    try {
      const admin = t.withIdentity(identity('admin'));
      await expect(admin.mutation(v2.reviewVerificationRequest, { requestId, approve: true, note: 'Checked record' })).rejects.toThrow('no longer manages');
      await admin.mutation(v2.reviewVerificationRequest, { requestId, approve: false, note: 'Claimant access revoked' });
    } finally { if (previous === undefined) delete process.env.ADMIN_USER_IDS; else process.env.ADMIN_USER_IDS = previous; }
  });
});
