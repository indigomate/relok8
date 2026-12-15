import { internalMutation, internalQuery, mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { requireIdentity } from './lib/auth';

const ALLOWED_SCOPES = new Set(['listings:read', 'properties:read', 'tenancies:read', 'webhooks:write']);
const ALLOWED_EVENTS = new Set([
  'listing.published',
  'listing.paused',
  'takeover.requested',
  'takeover.approved',
  'tenancy.transferred',
  'maintenance.created',
]);

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return Array.from(new Uint8Array(sig), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function randomHex(bytes = 24): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export const listApiKeys = query({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const keys = await ctx.db
      .query('apiKeys')
      .withIndex('by_owner', (query) => query.eq('ownerUserId', identity.subject))
      .collect();
    return keys
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(({ keyHash: _hash, ...safe }) => safe);
  },
});

export const createApiKey = mutation({
  args: {
    name: v.string(),
    environment: v.union(v.literal('sandbox'), v.literal('live')),
    scopes: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    const name = args.name.trim();
    if (!name || name.length > 80) throw new Error('Enter an API key name (1–80 characters)');
    const scopes = [...new Set(args.scopes.filter((scope) => ALLOWED_SCOPES.has(scope)))];
    if (!scopes.length) throw new Error('Select at least one valid API scope');

    const rawSecret = `r8_${args.environment === 'live' ? 'live' : 'test'}_${randomHex(24)}`;
    const keyHash = await sha256Hex(rawSecret);
    const keyPrefix = rawSecret.slice(0, 15);
    const now = Date.now();

    const id = await ctx.db.insert('apiKeys', {
      ownerUserId: identity.subject,
      name,
      keyPrefix,
      keyHash,
      scopes,
      environment: args.environment,
      status: 'active',
      createdAt: now,
    });
    return { id, keyPrefix, scopes, environment: args.environment, secret: rawSecret };
  },
});

export const revokeApiKey = mutation({
  args: { keyId: v.id('apiKeys') },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    const key = await ctx.db.get(args.keyId);
    if (!key || key.ownerUserId !== identity.subject) throw new Error('Forbidden');
    if (key.status !== 'revoked') {
      await ctx.db.patch(key._id, { status: 'revoked', revokedAt: Date.now() });
    }
    return { success: true };
  },
});

export const listWebhookEndpoints = query({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const endpoints = await ctx.db
      .query('webhookEndpoints')
      .withIndex('by_owner', (query) => query.eq('ownerUserId', identity.subject))
      .collect();
    const deliveries = await ctx.db
      .query('webhookDeliveries')
      .withIndex('by_owner', (query) => query.eq('ownerUserId', identity.subject))
      .collect();
    return {
      endpoints: endpoints
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(({ signingSecretHash: _hash, ...safe }) => safe),
      recentDeliveries: deliveries.sort((a, b) => b.createdAt - a.createdAt).slice(0, 20),
    };
  },
});

export const createWebhookEndpoint = mutation({
  args: {
    url: v.string(),
    description: v.optional(v.string()),
    events: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    let parsed: URL;
    try {
      parsed = new URL(args.url.trim());
    } catch {
      throw new Error('Enter a valid HTTPS webhook URL');
    }
    if (parsed.protocol !== 'https:') throw new Error('Webhook URL must use HTTPS');
    const events = [...new Set(args.events.filter((event) => ALLOWED_EVENTS.has(event)))];
    if (!events.length) throw new Error('Subscribe to at least one event');

    const signingSecret = `whsec_${randomHex(24)}`;
    const signingSecretHash = await sha256Hex(signingSecret);
    const signingSecretPreview = `${signingSecret.slice(0, 12)}...${signingSecret.slice(-4)}`;
    const now = Date.now();
    const id = await ctx.db.insert('webhookEndpoints', {
      ownerUserId: identity.subject,
      url: parsed.toString(),
      ...(args.description?.trim() ? { description: args.description.trim().slice(0, 200) } : {}),
      events,
      signingSecretHash,
      signingSecretPreview,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });
    return { id, url: parsed.toString(), events, signingSecretPreview, signingSecret };
  },
});

export const revokeWebhookEndpoint = mutation({
  args: { endpointId: v.id('webhookEndpoints') },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    const endpoint = await ctx.db.get(args.endpointId);
    if (!endpoint || endpoint.ownerUserId !== identity.subject) {
      throw new Error('Forbidden');
    }
    await ctx.db.patch(endpoint._id, { status: 'disabled', updatedAt: Date.now() });
    return { success: true };
  },
});

export const queueTestWebhookDelivery = mutation({
  args: {
    endpointId: v.id('webhookEndpoints'),
    eventType: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    const endpoint = await ctx.db.get(args.endpointId);
    if (!endpoint || endpoint.ownerUserId !== identity.subject) throw new Error('Forbidden');
    if (endpoint.status !== 'active') throw new Error('Enable the webhook endpoint before testing');
    if (!ALLOWED_EVENTS.has(args.eventType)) throw new Error('Unsupported webhook event');

    const eventId = `evt_${crypto.randomUUID()}`;
    const now = Date.now();
    const payload = JSON.stringify({
      id: eventId,
      type: args.eventType,
      createdAt: new Date(now).toISOString(),
      test: true,
      data: {
        platform: 'relok8.tech',
        propertyRef: 'R8-SANDBOX-DEMO',
      },
    });
    const signature = `sha256=${await hmacSha256Hex(endpoint.signingSecretHash, payload)}`;
    const deliveryId = await ctx.db.insert('webhookDeliveries', {
      endpointId: endpoint._id,
      ownerUserId: identity.subject,
      eventId,
      eventType: args.eventType,
      payload,
      signature,
      status: 'queued',
      attempts: 0,
      createdAt: now,
    });
    return { deliveryId, eventId, signature, status: 'queued' as const };
  },
});

export const authenticateBearerToken = internalMutation({
  args: {
    token: v.string(),
    requiredScope: v.string(),
  },
  handler: async (ctx, args) => {
    const keyHash = await sha256Hex(args.token.trim());
    const key = await ctx.db
      .query('apiKeys')
      .withIndex('by_key_hash', (query) => query.eq('keyHash', keyHash))
      .unique();
    if (!key || key.status !== 'active') return null;
    if (!key.scopes.includes(args.requiredScope)) return null;
    await ctx.db.patch(key._id, { lastUsedAt: Date.now() });
    return {
      ownerUserId: key.ownerUserId,
      environment: key.environment,
      scopes: key.scopes,
    };
  },
});

export const listAuthorizedPropertiesForOwner = internalQuery({
  args: { ownerUserId: v.string() },
  handler: async (ctx, args) => {
    const now = Date.now();
    const relationships = (await ctx.db
      .query('propertyRelationships')
      .withIndex('by_user', (query) => query.eq('userId', args.ownerUserId))
      .collect())
      .filter((rel) => rel.status === 'active' && !rel.revokedAt && rel.validFrom <= now && (!rel.validTo || rel.validTo > now));

    const results = [];
    for (const rel of relationships) {
      const property = await ctx.db.get(rel.propertyId);
      if (!property || property.status === 'archived') continue;
      results.push({
        id: String(property._id),
        publicRef: property.publicRef,
        kind: property.kind,
        city: property.city,
        countryCode: property.countryCode,
        verificationStatus: property.verificationStatus,
        relationshipType: rel.relationshipType,
        permissions: rel.permissions,
        updatedAt: property.updatedAt,
      });
    }
    return results;
  },
});
