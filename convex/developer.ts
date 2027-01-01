import { internalAction, internalMutation, internalQuery, mutation, query } from './_generated/server';
import { internal } from './_generated/api';
import type { Doc } from './_generated/dataModel';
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

function safeWebhookUrl(raw: string): URL {
  let url: URL;
  try { url = new URL(raw.trim()); }
  catch { throw new Error('Enter a valid HTTPS webhook URL'); }
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  const labels = host.split('.');
  if (url.protocol !== 'https:') throw new Error('Webhook URL must use HTTPS');
  if (raw.length > 2048 || url.username || url.password || url.port || url.hash ||
    host.startsWith('[') || /^\d+(?:\.\d+)*$/.test(host) ||
    labels.length < 2 || labels.some(label => !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)) ||
    ['localhost', 'local', 'internal', 'test', 'invalid', 'onion'].includes(labels.at(-1) || '') ||
    host.endsWith('.home.arpa')) {
    throw new Error('Webhook URL must use a public HTTPS hostname');
  }
  return url;
}

type WebhookDeliveryAttempt = {
  delivery: Doc<'webhookDeliveries'>;
  endpoint: Doc<'webhookEndpoints'>;
  attempts: number;
};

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

function fromHex(value: string): Uint8Array {
  const bytes = new Uint8Array(value.length / 2);
  for (let index = 0; index < bytes.length; index += 1) bytes[index] = Number.parseInt(value.slice(index * 2, index * 2 + 2), 16);
  return bytes;
}

function toHex(value: ArrayBuffer | Uint8Array): string {
  return Array.from(new Uint8Array(value instanceof Uint8Array ? value : value)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function webhookEncryptionKey() {
  const configured = process.env.WEBHOOK_ENCRYPTION_KEY;
  if (!configured || configured.length < 32) return null;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(configured));
  return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

async function encryptWebhookSecret(secret: string): Promise<string | undefined> {
  const key = await webhookEncryptionKey();
  if (!key) return undefined;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(secret));
  return `${toHex(iv)}.${toHex(ciphertext)}`;
}

async function decryptWebhookSecret(encrypted: string | undefined): Promise<string | undefined> {
  if (!encrypted) return undefined;
  const [ivHex, ciphertextHex] = encrypted.split('.');
  if (!ivHex || !ciphertextHex) return undefined;
  const key = await webhookEncryptionKey();
  if (!key) return undefined;
  try {
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromHex(ivHex) as unknown as BufferSource }, key, fromHex(ciphertextHex) as unknown as BufferSource);
    return new TextDecoder().decode(plaintext);
  } catch {
    return undefined;
  }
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
        .map(({ signingSecretHash: _hash, signingSecretEncrypted: _encrypted, ...safe }) => safe),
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
    const parsed = safeWebhookUrl(args.url);
    const existing = await ctx.db.query('webhookEndpoints').withIndex('by_owner', q => q.eq('ownerUserId', identity.subject)).collect();
    if (existing.filter(endpoint => endpoint.status === 'active').length >= 5) throw new Error('Maximum of five active webhook endpoints');
    const events = [...new Set(args.events.filter((event) => ALLOWED_EVENTS.has(event)))];
    if (!events.length) throw new Error('Subscribe to at least one event');

    const signingSecret = `whsec_${randomHex(24)}`;
    const signingSecretHash = await sha256Hex(signingSecret);
    const signingSecretEncrypted = await encryptWebhookSecret(signingSecret);
    if (!signingSecretEncrypted && process.env.NODE_ENV !== 'test') {
      throw new Error('Webhook encryption is not configured');
    }
    const signingSecretPreview = `${signingSecret.slice(0, 12)}...${signingSecret.slice(-4)}`;
    const now = Date.now();
    const id = await ctx.db.insert('webhookEndpoints', {
      ownerUserId: identity.subject,
      url: parsed.toString(),
      ...(args.description?.trim() ? { description: args.description.trim().slice(0, 200) } : {}),
      events,
      signingSecretHash,
      ...(signingSecretEncrypted ? { signingSecretEncrypted } : {}),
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
    const signingSecret = await decryptWebhookSecret(endpoint.signingSecretEncrypted)
      // Convex unit tests intentionally omit deployment encryption secrets.
      // Production delivery requires WEBHOOK_ENCRYPTION_KEY.
      || (process.env.NODE_ENV === 'test' ? endpoint.signingSecretHash : undefined);
    if (!signingSecret) throw new Error('Webhook encryption is not configured');
    const signature = `sha256=${await hmacSha256Hex(signingSecret, payload)}`;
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
    if (process.env.NODE_ENV !== 'test') {
      await ctx.scheduler.runAfter(0, (internal as any).developer.deliverWebhook, { deliveryId });
    }
    return { deliveryId, eventId, signature, status: 'queued' as const };
  },
});

export const markWebhookSending = internalMutation({
  args: { deliveryId: v.id('webhookDeliveries') },
  handler: async (ctx, args) => {
    const delivery = await ctx.db.get(args.deliveryId);
    if (!delivery || delivery.status === 'delivered' || delivery.status === 'sending' || delivery.attempts >= 5) return null;
    const endpoint = await ctx.db.get(delivery.endpointId);
    if (!endpoint || endpoint.status !== 'active') return null;
    await ctx.db.patch(delivery._id, { status: 'sending', attempts: delivery.attempts + 1 });
    return { delivery, endpoint, attempts: delivery.attempts + 1 };
  },
});

export const markWebhookResult = internalMutation({
  args: {
    deliveryId: v.id('webhookDeliveries'),
    success: v.boolean(),
    httpStatus: v.optional(v.number()),
    errorMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const delivery = await ctx.db.get(args.deliveryId);
    if (!delivery) return null;
    const now = Date.now();
    if (args.success) {
      await ctx.db.patch(delivery._id, {
        status: 'delivered',
        httpStatus: args.httpStatus,
        errorMessage: undefined,
        deliveredAt: now,
      });
      return { retry: false };
    }
    const retry = delivery.attempts < 5;
    await ctx.db.patch(delivery._id, {
      status: retry ? 'queued' : 'failed',
      httpStatus: args.httpStatus,
      errorMessage: args.errorMessage?.slice(0, 500) || 'Webhook delivery failed',
    });
    return { retry };
  },
});

export const deliverWebhook = internalAction({
  args: { deliveryId: v.id('webhookDeliveries') },
  handler: async (ctx, args): Promise<{ delivered: boolean; skipped?: boolean; status?: number }> => {
    const attempt = await ctx.runMutation((internal as any).developer.markWebhookSending, args) as WebhookDeliveryAttempt | null;
    if (!attempt) return { delivered: false, skipped: true };
    const signingSecret = await decryptWebhookSecret(attempt.endpoint.signingSecretEncrypted);
    if (!signingSecret) {
      const result = await ctx.runMutation((internal as any).developer.markWebhookResult, {
        deliveryId: args.deliveryId,
        success: false,
        errorMessage: 'Webhook encryption is not configured',
      });
      if (result?.retry) {
        await ctx.scheduler.runAfter(
          Math.min(attempt.attempts * 60_000, 15 * 60_000),
          (internal as any).developer.deliverWebhook,
          args,
        );
      }
      return { delivered: false, skipped: false };
    }
    try {
      const signature = `sha256=${await hmacSha256Hex(signingSecret, attempt.delivery.payload)}`;
      const destination = safeWebhookUrl(attempt.endpoint.url);
      const response = await fetch(destination.toString(), {
        method: 'POST',
        redirect: 'error',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Relok8-Webhooks/1.0',
          'X-Relok8-Event-ID': attempt.delivery.eventId,
          'X-Relok8-Signature': signature,
        },
        body: attempt.delivery.payload,
        signal: AbortSignal.timeout(10_000),
      });
      const result = await ctx.runMutation((internal as any).developer.markWebhookResult, {
        deliveryId: args.deliveryId,
        success: response.ok,
        httpStatus: response.status,
        errorMessage: response.ok ? undefined : `Endpoint returned HTTP ${response.status}`,
      });
      if (result?.retry) await ctx.scheduler.runAfter(Math.min(attempt.attempts * 60_000, 15 * 60_000), (internal as any).developer.deliverWebhook, args);
      return { delivered: response.ok, status: response.status };
    } catch (error) {
      const result = await ctx.runMutation((internal as any).developer.markWebhookResult, {
        deliveryId: args.deliveryId,
        success: false,
        errorMessage: error instanceof Error ? error.message : 'Webhook delivery failed',
      });
      if (result?.retry) await ctx.scheduler.runAfter(Math.min(attempt.attempts * 60_000, 15 * 60_000), (internal as any).developer.deliverWebhook, args);
      return { delivered: false };
    }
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
    const now = Date.now();
    const operation = `api:${String(key._id)}`;
    const bucket = await ctx.db.query('rateLimits').withIndex('by_user_operation', (query) => query.eq('userId', operation).eq('operation', 'read')).unique();
    if (bucket && now - bucket.start < 60_000 && bucket.count >= 600) return { rateLimited: true as const };
    if (bucket) {
      await ctx.db.patch(bucket._id, now - bucket.start >= 60_000 ? { start: now, count: 1 } : { count: bucket.count + 1 });
    } else {
      await ctx.db.insert('rateLimits', { userId: operation, operation: 'read', start: now, count: 1 });
    }
    await ctx.db.patch(key._id, { lastUsedAt: now });
    return {
      ownerUserId: key.ownerUserId,
      environment: key.environment,
      scopes: key.scopes,
      rateLimited: false as const,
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
      .filter((rel: Doc<'propertyRelationships'>) => rel.status === 'active' && !rel.revokedAt && rel.validFrom <= now && (!rel.validTo || rel.validTo > now));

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
