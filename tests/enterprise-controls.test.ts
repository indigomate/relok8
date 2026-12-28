import { describe, expect, test } from 'vitest';
import { convexTest } from 'convex-test';
import schema from '../convex/schema';
import { api } from '../convex/_generated/api';

const modules = import.meta.glob('../convex/**/*.{ts,js}');
const identity = (subject: string) => ({
  subject,
  issuer: 'https://clerk.example.test',
  email: `${subject}@example.test`,
  emailVerified: true,
});

describe('enterprise organization and tenancy controls', () => {
  test('organization managers can see portfolio properties and removed members lose access', async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity(identity('user_owner'));
    const member = t.withIdentity(identity('user_member'));
    const organizationId = await owner.mutation((api as any).organizations.create, {
      name: 'North Star Housing',
      countryCode: 'PL',
    });
    await owner.mutation((api as any).organizations.addMember, {
      organizationId,
      userId: 'user_member',
      role: 'manager',
    });
    const propertyId = await owner.mutation((api as any).propertiesV2.createProperty, {
      organizationId,
      kind: 'building',
      city: 'Lublin',
      title: 'North Star House',
      addressLine1: 'Test Street 1',
    });

    expect(await member.query((api as any).propertiesV2.getPrivate, { propertyId })).toMatchObject({ title: 'North Star House' });
    expect((await member.query((api as any).propertiesV2.getWorkspaceOverview, { role: 'landlord' })).length).toBe(1);
    const viewer = t.withIdentity(identity('user_viewer'));
    await owner.mutation((api as any).organizations.addMember, { organizationId, userId: 'user_viewer', role: 'viewer' });
    expect(await viewer.query(api.workflow.workspaceAccess, {})).toMatchObject({ landlord: false });
    await expect(viewer.mutation((api as any).propertiesV2.createProperty, {
      kind: 'apartment', city: 'Lublin', title: 'Unrelated', addressLine1: 'Another Street 4',
    })).rejects.toThrow('Set up your landlord workspace');

    await owner.mutation((api as any).organizations.removeMember, { organizationId, userId: 'user_member' });
    await expect(member.query((api as any).propertiesV2.getPrivate, { propertyId })).rejects.toThrow('Forbidden');
  });

  test('a tenant cannot attach a document to another property tenancy', async () => {
    const t = convexTest(schema, modules);
    const first = t.withIdentity(identity('first'));
    const second = t.withIdentity(identity('second'));
    const create = (client: any, title: string) => client.mutation(api.leases.create, {
      title,
      address: `${title} Street 1`,
      city: 'Lublin',
      monthlyRent: 1000,
      deposit: 1000,
      roomType: 'Room',
      areaM2: 18,
      moveInDate: '2027-01-01',
      leaseEndDate: '2027-12-31',
      amenities: [],
      images: [],
      landlordEmailPending: true,
      landlordContactPhone: '+48123456789',
    });
    await create(first, 'First');
    await create(second, 'Second');
    const firstWorkspace = await first.query((api as any).propertiesV2.getWorkspaceOverview, { role: 'tenant' });
    const secondWorkspace = await second.query((api as any).propertiesV2.getWorkspaceOverview, { role: 'tenant' });
    const firstProperty = firstWorkspace[0].property._id;
    const secondTenancy = secondWorkspace[0].tenancies[0]._id;

    await expect(first.mutation((api as any).propertiesV2.addPropertyDocument, {
      propertyId: firstProperty,
      tenancyId: secondTenancy,
      kind: 'receipt',
      title: 'Cross-property document',
      visibility: 'tenant_only',
    })).rejects.toThrow('Forbidden');
  });
});

