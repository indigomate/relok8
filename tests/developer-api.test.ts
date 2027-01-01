import { describe, expect, test } from 'vitest';
import { convexTest } from 'convex-test';
import schema from '../convex/schema';
import { api } from '../convex/_generated/api';

const modules = import.meta.glob('../convex/**/*.{ts,js}');
const ident = (subject: string) => ({
  subject,
  issuer: 'https://clerk.example.test',
  name: subject,
  email: `${subject}@example.test`,
  emailVerified: true,
});

describe('Relok8 Tech API & Webhooks (relok8.tech)', () => {
  test('serves health, OpenAPI 3.1 spec, redacted public listings, and scoped Bearer /api/v1/properties', async () => {
    const t = convexTest(schema, modules);
    const landlord = t.withIdentity(ident('landlord-dev'));
    await landlord.mutation(api.profiles.startLandlordWorkspace, {});

    await landlord.mutation((api as any).propertiesV2.createProperty, {
      kind: 'apartment',
      city: 'Lublin',
      title: 'Portfolio Studio 1',
      addressLine1: 'Narutowicza 12/3',
    });

    await landlord.mutation(api.leases.create, {
      title: 'Sunny Room Near UMCS',
      address: 'Akademicka 19/5',
      city: 'Lublin',
      monthlyRent: 1400,
      deposit: 1400,
      roomType: 'Private room',
      areaM2: 16,
      moveInDate: '2027-02-01',
      leaseEndDate: '2027-09-30',
      amenities: ['Wi-Fi'],
      images: [],
      landlordEmailPending: true,
      landlordContactPhone: '+48123456789',
    });

    const healthRes = await t.fetch('/api/v1/health', { method: 'GET' });
    expect(healthRes.status).toBe(200);
    expect(await healthRes.json()).toMatchObject({
      service: 'relok8-platform-api',
      domains: {
        public: 'https://relok8.online',
        os: 'https://relok8.io',
        developer: 'https://relok8.tech',
      },
      status: 'operational',
    });

    const openApiRes = await t.fetch('/api/v1/openapi.json', { method: 'GET' });
    expect(openApiRes.status).toBe(200);
    expect((await openApiRes.json()).openapi).toBe('3.1.0');

    const listingsRes = await t.fetch('/api/v1/listings?city=Lublin', { method: 'GET' });
    expect(listingsRes.status).toBe(200);
    expect(listingsRes.headers.get('access-control-allow-origin')).toBe('*');
    const listingsJson = await listingsRes.json();
    expect(listingsJson.count).toBe(1);
    expect(listingsJson.data[0]).toMatchObject({ city: 'Lublin', rentMinor: 140000, currency: 'PLN' });
    expect(listingsJson.data[0]).not.toHaveProperty('addressLine1');

    // Unauthenticated -> 401 without wildcard CORS
    const unauthPropsRes = await t.fetch('/api/v1/properties', { method: 'GET' });
    expect(unauthPropsRes.status).toBe(401);
    expect(unauthPropsRes.headers.get('access-control-allow-origin')).toBeNull();
    expect(unauthPropsRes.headers.get('vary')).toBe('Authorization');

    // Scoped key without properties:read -> 403
    const limitedKey = await landlord.mutation((api as any).developer.createApiKey, {
      name: 'Listings Only',
      environment: 'sandbox',
      scopes: ['listings:read'],
    });
    expect(
      (await t.fetch('/api/v1/properties', {
        method: 'GET',
        headers: { Authorization: `Bearer ${limitedKey.secret}` },
      })).status,
    ).toBe(403);

    // Properly scoped key -> 200 and raw secret is never stored in DB
    const fullKey = await landlord.mutation((api as any).developer.createApiKey, {
      name: 'PMS Sync',
      environment: 'sandbox',
      scopes: ['properties:read'],
    });
    const storedKey = await t.run((ctx) => ctx.db.get(fullKey.id));
    expect((storedKey as any)?.keyHash).toBeTruthy();
    expect((storedKey as any)?.keyHash).not.toBe(fullKey.secret);
    const listedKeys = await landlord.query((api as any).developer.listApiKeys, {});
    expect(listedKeys.every((k: any) => !('keyHash' in k))).toBe(true);

    const propsRes = await t.fetch('/api/v1/properties', {
      method: 'GET',
      headers: { Authorization: `Bearer ${fullKey.secret}` },
    });
    expect(propsRes.status).toBe(200);
    expect(propsRes.headers.get('access-control-allow-origin')).toBeNull();
    expect(propsRes.headers.get('vary')).toBe('Authorization');
    const propsJson = await propsRes.json();
    expect(propsJson.count).toBe(2);

    // Revoking key immediately blocks API access
    await landlord.mutation((api as any).developer.revokeApiKey, { keyId: fullKey.id });
    expect(
      (await t.fetch('/api/v1/properties', {
        method: 'GET',
        headers: { Authorization: `Bearer ${fullKey.secret}` },
      })).status,
    ).toBe(403);
  });

  test('enforces HTTPS webhooks and queues HMAC-SHA256 signed test deliveries', async () => {
    const t = convexTest(schema, modules);
    const dev = t.withIdentity(ident('partner-dev'));

    await expect(
      dev.mutation((api as any).developer.createWebhookEndpoint, {
        url: 'http://insecure.example.com/hook',
        events: ['listing.published'],
      }),
    ).rejects.toThrow('HTTPS');

    for (const url of ['https://localhost/hook', 'https://127.0.0.1/hook', 'https://[::1]/hook', 'https://metadata.internal/hook', 'https://partner.example.com:8443/hook', 'https://user:pass@partner.example.com/hook']) {
      await expect(dev.mutation((api as any).developer.createWebhookEndpoint, { url, events: ['listing.published'] })).rejects.toThrow('public HTTPS hostname');
    }

    const created = await dev.mutation((api as any).developer.createWebhookEndpoint, {
      url: 'https://partner.example.com/webhooks/relok8',
      description: 'Production handler',
      events: ['listing.published', 'tenancy.transferred'],
    });
    expect(created.signingSecret).toMatch(/^whsec_/);

    const delivery = await dev.mutation((api as any).developer.queueTestWebhookDelivery, {
      endpointId: created.id,
      eventType: 'tenancy.transferred',
    });
    expect(delivery.signature).toMatch(/^sha256=[a-f0-9]{64}$/);
    expect(delivery.status).toBe('queued');

    const state = await dev.query((api as any).developer.listWebhookEndpoints, {});
    expect(state.endpoints).toHaveLength(1);
    expect(state.endpoints[0]).not.toHaveProperty('signingSecretHash');
    expect(state.recentDeliveries).toHaveLength(1);
  });
});
