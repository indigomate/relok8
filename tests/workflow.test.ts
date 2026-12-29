import { describe, test, expect } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api, internal } from "../convex/_generated/api";
import { invitationKey } from "../convex/lib/invitations";
import { emptyListingDraft, invalidListingStep, knownMonthlyCost } from "../src/utils/listingFlow";
import { parseRoute } from "../src/utils/router";
import { housingTerms, housingTermsVersion } from '../convex/lib/listingTerms';
const modules = import.meta.glob("../convex/**/*.{ts,js}");
const ident = (subject: string) => ({
  subject,
  issuer: "https://clerk.example.test",
  name: subject,
  email: subject + "@example.test",
  emailVerified: true,
});
const listing = {
  title: "Room",
  address: "Test Street",
  city: "Warsaw",
  monthlyRent: 2000,
  deposit: 2000,
  roomType: "Studio",
  areaM2: 25,
  floor: 0,
  moveInDate: "2027-01-01",
  leaseEndDate: "2027-06-30",
  amenities: [],
  images: [],
  landlordContactEmail: "landlord@example.test",
  landlordContactPhone: "+48123456789",
};
async function setup(connectLandlord = true) {
  const t = convexTest(schema, modules);
  const owner = t.withIdentity(ident("owner")),
    a = t.withIdentity(ident("a")),
    b = t.withIdentity(ident("b")),
    landlord = t.withIdentity(ident("landlord"));
  const id = await owner.mutation(api.leases.create, listing);
  if (connectLandlord) {
    const { token } = await owner.mutation(api.domain.write, {
      operation: "invitation",
      input: {
        placeId: id,
        email: "landlord@example.test",
        role: "landlord",
        scheduleDelivery: false,
      },
    });
    await landlord.mutation((internal as any).domain.acceptInvitationInternal, {
      token,
      subject: "landlord",
      email: "landlord@example.test",
    });
  }
  return { t, owner, a, b, landlord, id };
}
const apply = async (client: any, id: string) => {
  const lease = await client.query(api.leases.getById, { id });
  return client.mutation(api.workflow.request, {
    listingId: id,
    message: "I would like a viewing and to move in January.",
    termsAccepted: true,
    termsVersion: housingTermsVersion(housingTerms(lease)),
  });
};
describe("new housing journeys", () => {
  test('housing terms are reviewed before applying and reconfirmed after material edits', async () => {
    const { owner, a, b, landlord, id } = await setup();
    await expect(a.mutation(api.workflow.request, { listingId: id, message: 'Interested', termsAccepted: false, termsVersion: '' }))
      .rejects.toThrow('Review the advertised housing terms');
    const applicationId = await apply(a, id);
    const initial = (await a.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications[0];
    expect(initial.termsSnapshot).toMatchObject({ rentMinor: 200000, depositMinor: 200000, availableFrom: '2027-01-01' });
    expect(initial.termsNeedReview).toBe(false);
    await owner.mutation(api.domain.write, { operation: 'updatePlace', input: { placeId: id, updates: { rentPLN: 2250, rules: 'No smoking' } } });
    const changed = (await a.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications[0];
    expect(changed.termsNeedReview).toBe(true);
    expect(changed.currentTerms).toMatchObject({ rentMinor: 225000, advertisedNotes: 'No smoking' });
    await expect(b.mutation(api.workflow.request, { listingId: id, message: 'Interested in viewing', termsAccepted: true, termsVersion: housingTermsVersion(initial.termsSnapshot) }))
      .rejects.toThrow('housing terms changed');
    await expect(landlord.mutation(api.workflow.decide, { applicationId, decision: 'approved', reason: '' }))
      .rejects.toThrow('Applicant must review');
    await expect(b.mutation(api.workflow.confirmTerms, { applicationId, termsVersion: housingTermsVersion(changed.currentTerms) })).rejects.toThrow('unavailable');
    await expect(a.mutation(api.workflow.confirmTerms, { applicationId, termsVersion: housingTermsVersion(initial.termsSnapshot) })).rejects.toThrow('housing terms changed');
    await a.mutation(api.workflow.confirmTerms, { applicationId, termsVersion: housingTermsVersion(changed.currentTerms) });
    const reviewed = (await a.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications[0];
    expect(reviewed.termsNeedReview).toBe(false);
    expect(reviewed.timeline.map((entry: any) => entry.type)).toEqual(['requested', 'terms_confirmed']);
    await landlord.mutation(api.workflow.decide, { applicationId, decision: 'approved', reason: '' });
    expect((await a.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications[0].termsSnapshot.rentMinor).toBe(225000);
    expect((await a.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications[0].agreedTermsVersion).toBe(housingTermsVersion(changed.currentTerms));
  });
  test('an older request without a terms snapshot requires applicant review', async () => {
    const { t, a, landlord, id } = await setup();
    const applicationId = await apply(a, id);
    await t.run(async ctx => {
      const request = await ctx.db.get(applicationId);
      await ctx.db.patch(applicationId, { data: { ...(request as any).data, termsSnapshot: undefined, termsVersion: undefined } });
    });
    const pending = (await a.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications[0];
    expect(pending).toMatchObject({ termsNeedReview: true, nextAction: 'confirm_terms' });
    await expect(landlord.mutation(api.workflow.decide, { applicationId, decision: 'approved', reason: '' }))
      .rejects.toThrow('Applicant must review');
    await a.mutation(api.workflow.confirmTerms, { applicationId, termsVersion: housingTermsVersion(pending.currentTerms) });
    await landlord.mutation(api.workflow.decide, { applicationId, decision: 'approved', reason: '' });
  });
  test('follow-up reminders reach only the person with an action and do not duplicate', async () => {
    const { t, owner, a, b, landlord, id } = await setup();
    const applicationId = await apply(a, id);
    const now = Date.now() + 25 * 60 * 60_000;
    expect(await t.mutation((internal as any).workflow.queueApplicationReminders, { now, enabled: false }))
      .toMatchObject({ queued: 0, disabled: true });
    expect(await t.mutation((internal as any).workflow.queueApplicationReminders, { now, enabled: true }))
      .toMatchObject({ queued: 1, isDone: true });
    expect(await t.mutation((internal as any).workflow.queueApplicationReminders, { now, enabled: true }))
      .toMatchObject({ queued: 0, isDone: true });
    const landlordNotices = await landlord.query(api.domain.read, { operation: 'notifications', input: {} });
    expect(landlordNotices.filter((notice: any) => notice.body.includes('waiting for your review'))).toHaveLength(1);
    expect((await a.query(api.domain.read, { operation: 'notifications', input: {} })).filter((notice: any) => notice.body.includes('waiting for your review'))).toHaveLength(0);
    expect((await b.query(api.domain.read, { operation: 'notifications', input: {} })).filter((notice: any) => notice.body.includes('waiting for your review'))).toHaveLength(0);
    const queuedEmail = (await t.run(ctx => ctx.db.query('emailDeliveries').collect()))
      .find(delivery => delivery.template === 'workflow_reminder' && delivery.userId === 'landlord');
    expect(queuedEmail?.templateData).toMatchObject({ actionKey: 'review_request', participantRole: 'landlord' });
    expect((queuedEmail?.templateData as any)?.ctaUrl).toContain('workspace=landlord');
    expect(JSON.stringify(queuedEmail?.templateData)).not.toContain('Test Street');
    await landlord.mutation(api.workflow.decide, { applicationId, decision: 'approved', reason: '' });
    await t.mutation(internal.emails.markSending, { deliveryId: queuedEmail!._id });
    expect((await t.run(ctx => ctx.db.get(queuedEmail!._id)))?.status).toBe('suppressed');
    expect(await t.mutation((internal as any).workflow.queueApplicationReminders, { now: Date.now() + 49 * 60 * 60_000, enabled: true }))
      .toMatchObject({ queued: 3, isDone: true });
    const ownerNotices = await owner.query(api.domain.read, { operation: 'notifications', input: {} });
    expect(ownerNotices.some((notice: any) => notice.body.includes('handover step'))).toBe(true);
  });
  test('a withdrawn request has no pending follow-up reminder', async () => {
    const { t, a, id } = await setup();
    const applicationId = await apply(a, id);
    await a.mutation(api.workflow.decide, { applicationId, decision: 'withdrawn', reason: 'Plans changed' });
    expect(await t.mutation((internal as any).workflow.queueApplicationReminders, { now: Date.now() + 2 * 86_400_000, enabled: true }))
      .toMatchObject({ queued: 0, isDone: true });
  });
  test('email follow-up obeys the recipient preference even after being queued', async () => {
    const { t, a, id } = await setup();
    const applicationId = await apply(a, id);
    await t.run(async ctx => {
      const application = await ctx.db.get(applicationId);
      await ctx.db.patch(applicationId, { data: { ...(application as any).data, createdAt: Date.now() - 26 * 60 * 60_000 } });
    });
    await t.mutation((internal as any).workflow.queueApplicationReminders, { enabled: true });
    const delivery = (await t.run(ctx => ctx.db.query('emailDeliveries').collect()))
      .find(row => row.template === 'workflow_reminder' && row.userId === 'landlord');
    expect(delivery).toBeTruthy();
    await t.run(async ctx => {
      const profile = await ctx.db.query('profiles').withIndex('by_userId', q => q.eq('userId', 'landlord')).unique();
      await ctx.db.patch(profile!._id, { emailListingReminders: false });
    });
    await t.action(internal.emails.deliver, { deliveryId: delivery!._id });
    expect((await t.run(ctx => ctx.db.get(delivery!._id)))?.status).toBe('suppressed');
  });
  test('application timelines and next actions stay scoped to each participant', async () => {
    const { t, owner, a, b, landlord, id } = await setup();
    const first = await apply(a, id);
    const second = await apply(b, id);
    const mine = (await a.query(api.workflow.activity, { workspace: 'tenant' }))[0];
    expect(mine.applications).toHaveLength(1);
    expect(mine.applications[0]).toMatchObject({ id: first, nextAction: 'wait_for_landlord', timeline: [{ type: 'requested', role: 'applicant' }] });
    expect((await b.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications.map((application: any) => application.id)).toEqual([second]);
    expect((await owner.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications).toHaveLength(2);
    const onloSummary = await t.query((internal as any).httpApi.onloUserApplicationSummary, { userId: 'a' });
    expect(onloSummary.submittedApplications).toMatchObject([{ applicationId: first, nextAction: 'wait_for_landlord' }]);
    expect(JSON.stringify(onloSummary)).not.toContain('Test Street');
    expect((await landlord.query(api.workflow.activity, { workspace: 'landlord' }))[0].applications.find((application: any) => application.id === first).nextAction).toBe('review_request');
    await landlord.mutation(api.workflow.decide, { applicationId: first, decision: 'approved', reason: '' });
    const approved = (await a.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications[0];
    expect(approved.timeline.map((entry: any) => entry.type)).toEqual(['requested', 'approved']);
    expect(approved.nextAction).toBe('confirm_documents');
    const declined = (await b.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications[0];
    expect(declined.timeline.map((entry: any) => entry.type)).toEqual(['requested', 'declined']);
    expect(declined.nextAction).toBe('closed');
    await a.mutation(api.workflow.confirm, { applicationId: first, step: 'documents', confirmed: true });
    const waiting = (await a.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications[0];
    expect(waiting.nextAction).toBe('wait_for_participants');
    expect(waiting.timeline.at(-1)).toMatchObject({ type: 'confirmation_updated', step: 'documents', role: 'applicant', confirmed: true });
  });
  test('expired requests transition once and retain their private history', async () => {
    const { t, a, b, id } = await setup();
    const applicationId = await apply(a, id);
    await t.run(ctx => ctx.db.patch(applicationId, { data: { status: 'requested', createdAt: Date.now() - 10_000, expiresAt: Date.now() - 1_000 } }));
    expect(await t.mutation((internal as any).workflow.expireApplications, {})).toMatchObject({ expiredCount: 1, isDone: true });
    expect(await t.mutation((internal as any).workflow.expireApplications, {})).toMatchObject({ expiredCount: 0, isDone: true });
    const mine = (await a.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications[0];
    expect(mine).toMatchObject({ status: 'expired', nextAction: 'closed' });
    expect(mine.timeline.map((entry: any) => entry.type)).toEqual(['requested', 'expired']);
    expect(await b.query(api.workflow.activity, { workspace: 'tenant' })).toEqual([]);
    const notices = await a.query(api.domain.read, { operation: 'notifications', input: {} });
    expect(notices.filter((notice: any) => notice.body.includes('expired'))).toHaveLength(1);
  });
  test('approving another applicant does not turn an expired request into a decline', async () => {
    const { t, a, b, landlord, id } = await setup();
    const first = await apply(a, id);
    const stale = await apply(b, id);
    await t.run(ctx => ctx.db.patch(stale, { data: { status: 'requested', createdAt: Date.now() - 10_000, expiresAt: Date.now() - 1_000 } }));
    await landlord.mutation(api.workflow.decide, { applicationId: first, decision: 'approved', reason: '' });
    expect((await b.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications[0].status).toBe('expired');
    await t.mutation((internal as any).workflow.expireApplications, {});
    expect((await b.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications[0].timeline.map((entry: any) => entry.type)).toEqual(['requested', 'expired']);
  });
  test("request is idempotent, private, and does not lock the listing", async () => {
    const { t, owner, a, b, id } = await setup();
    const request = await apply(a, id);
    expect(await apply(a, id)).toBe(request);
    expect((await t.query(api.leases.getById, { id }))?.isLocked).toBe(false);
    expect(await b.query(api.workflow.activity, {})).toEqual([]);
    expect(
      (await owner.query(api.workflow.activity, {}))[0].applications,
    ).toHaveLength(1);
    const deliveries = await t.run((ctx) => ctx.db.query("emailDeliveries").collect());
    expect(deliveries.filter((delivery) => delivery.template === "takeover_request")).toHaveLength(2);
  });
  test("anonymous and self applications are rejected", async () => {
    const { t, owner, id } = await setup();
    await expect(apply(t, id)).rejects.toThrow("Authentication");
    await expect(apply(owner, id)).rejects.toThrow("own listing");
  });
  test("only landlord decides and competing approvals cannot succeed", async () => {
    const { owner, a, b, landlord, id } = await setup();
    const first = await apply(a, id),
      second = await apply(b, id);
    await expect(
      owner.mutation(api.workflow.decide, {
        applicationId: first,
        decision: "approved",
        reason: "",
      }),
    ).rejects.toThrow("Forbidden");
    const results = await Promise.allSettled(
      [first, second].map((applicationId) =>
        landlord.mutation(api.workflow.decide, {
          applicationId,
          decision: "approved",
          reason: "",
        }),
      ),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });
  test("expired requests display expired and cannot be approved", async () => {
    const { t, a, landlord, id } = await setup();
    const app = await apply(a, id);
    await t.run(async (ctx) => {
      const row: any = await ctx.db.get(app);
      await ctx.db.patch(app, {
        data: { ...row!.data, expiresAt: Date.now() - 1000 },
      });
    });
    expect(
      (await a.query(api.workflow.activity, {}))[0].applications[0].status,
    ).toBe("expired");
    await expect(
      landlord.mutation(api.workflow.decide, {
        applicationId: app,
        decision: "approved",
        reason: "",
      }),
    ).rejects.toThrow("no longer active");
  });
  test("withdrawal is applicant-only and allows a later request", async () => {
    const { a, b, id } = await setup();
    const applicationId = await apply(a, id);
    await expect(
      b.mutation(api.workflow.decide, {
        applicationId,
        decision: "withdrawn",
        reason: "Changed plans",
      }),
    ).rejects.toThrow("Forbidden");
    await a.mutation(api.workflow.decide, {
      applicationId,
      decision: "withdrawn",
      reason: "Changed plans",
    });
    expect(await apply(a, id)).not.toBe(applicationId);
  });
  test("three participants confirm in order before handover completes", async () => {
    const { t, owner, a, b, landlord, id } = await setup();
    const applicationId = await apply(a, id);
    await landlord.mutation(api.workflow.decide, {
      applicationId,
      decision: "approved",
      reason: "",
    });
    await expect(
      b.mutation(api.workflow.confirm, {
        applicationId,
        step: "documents",
        confirmed: true,
      }),
    ).rejects.toThrow("Forbidden");
    await expect(
      a.mutation(api.workflow.confirm, {
        applicationId,
        step: "keys",
        confirmed: true,
      }),
    ).rejects.toThrow("previous step");
    for (const step of ["documents", "deposit", "keys"] as const) {
      for (const client of [owner, landlord, a])
        await client.mutation(api.workflow.confirm, {
          applicationId,
          step,
          confirmed: true,
        });
    }
    expect((await t.query(api.leases.getById, { id }))?.status).toBe(
      "TRANSFERRED",
    );
    expect(
      (await a.query(api.workflow.activity, {}))[0].applications[0].status,
    ).toBe("completed");
    const finished = (await a.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications[0];
    expect(finished.nextAction).toBe('complete');
    expect(finished.timeline.map((entry: any) => entry.type)).toEqual([
      'requested', 'approved', ...Array(9).fill('confirmation_updated'), 'completed',
    ]);
    expect(await owner.query(api.leases.myHome, {})).toBeNull();
    expect(await a.query(api.leases.myHome, {})).toMatchObject({id, owner: false, status: 'TRANSFERRED', workspaceAvailable:true});
    await expect(a.mutation(api.leases.create, listing)).rejects.toThrow(/already have a home/);
    const [transferred] = await a.query((api as any).propertiesV2.getWorkspaceOverview, {role:'tenant'});
    expect(transferred.property.legacyLeaseId).toBe(id);
    await expect(owner.mutation(api.leases.deleteLease, {id})).rejects.toThrow('transferred');
    await expect(owner.mutation(api.domain.write,{operation:'updatePlace',input:{placeId:id,updates:{title:'Changed'}}})).rejects.toThrow('read-only');
    expect((await a.query(api.leases.myHome,{}))?.id).toBe(id);
    expect(await t.query(api.leases.get, {})).toEqual([]);
    const mappings = await t.run((ctx) => ctx.db.query('legacyEntityMappings').collect());
    const properties = await t.run((ctx) => ctx.db.query('properties').collect());
    const tenancies = await t.run((ctx) => ctx.db.query('tenancies').collect());
    const propertyListings = await t.run((ctx) => ctx.db.query('propertyListings').collect());
    const parties = await t.run((ctx) => ctx.db.query('tenancyParties').collect());
    expect(mappings).toHaveLength(1);
    expect(properties).toHaveLength(1);
    expect(tenancies.map((tenancy) => tenancy.status).sort()).toEqual(['current', 'ended']);
    const currentTenancy = tenancies.find((tenancy) => tenancy.status === 'current');
    const endedTenancy = tenancies.find((tenancy) => tenancy.status === 'ended');
    expect(currentTenancy?.propertyId).toBe(properties[0]._id);
    expect(endedTenancy?.propertyId).toBe(properties[0]._id);
    expect(propertyListings).toHaveLength(1);
    expect(propertyListings[0]).toMatchObject({ propertyId: properties[0]._id, tenancyId: currentTenancy?._id, status: 'closed' });
    expect(parties.filter((party) => party.tenancyId === endedTenancy?._id).every((party) => party.status === 'ended')).toBe(true);
    expect(parties.filter((party) => party.tenancyId === currentTenancy?._id).map((party) => party.userId).sort()).toEqual(['a', 'landlord']);
    const reconciliation = await t.query((internal as any).propertyMigration.reconcileLease, { leaseId: (await t.run((ctx) => ctx.db.query('leases').first()))!._id });
    expect(reconciliation).toMatchObject({ mapped: true, differences: [] });
    const deliveries = await t.run((ctx) => ctx.db.query("emailDeliveries").collect());
    expect(deliveries.filter((delivery) => delivery.template === "takeover_approved")).toHaveLength(3);
    expect(deliveries.filter((delivery) => delivery.template === "handover_action")).toHaveLength(16);
    expect(deliveries.filter((delivery) => delivery.template === "handover_complete")).toHaveLength(3);
  });
  test("handover isolates private home chat and revokes even legacy workspace access", async () => {
    const { t, owner, a, b, landlord, id } = await setup();
    const room = (client: typeof a) =>
      client.query(api.domain.read, { operation: "roomMessages", input: { placeId: id } });
    const send = (client: typeof a, body: string, expectedTenantId: string) =>
      client.mutation(api.domain.write, { operation: "roomMessage", input: { placeId: id, body, expectedTenantId } });
    const queueAlert = async () => {
      const threadId = "place-room-" + id;
      await t.run(async ctx => {
        const row = await ctx.db.query("domainRecords")
          .withIndex("by_key", q => q.eq("kind", "room-thread").eq("key", threadId)).unique();
        await ctx.db.patch(row!._id, { data: { ...row!.data, lastMessageAt: Date.now() - 180000 } });
      });
      const result = await t.mutation(internal.emailAutomation.queueThreadMessageNotifications, { threadId });
      expect(result.queued).toBe(1);
      const alerts = await t.run(ctx => ctx.db.query("emailDeliveries").collect());
      return alerts.filter(d => d.template === "unread_message").at(-1)!;
    };
    const old = await send(owner, "Old private message", "owner");
    const oldAlert = await queueAlert();
    expect(await room(landlord)).toHaveLength(1);
    const applicationId = await apply(a, id);
    await apply(b, id);
    await landlord.mutation(api.workflow.decide, { applicationId, decision: "approved", reason: "" });
    for (const step of ["documents", "deposit", "keys"] as const) {
      for (const client of [landlord, owner, a]) {
        await client.mutation(api.workflow.confirm, { applicationId, step, confirmed: true });
      }
    }
    await expect(room(owner)).rejects.toThrow("Forbidden");
    await expect(send(owner, "Wrong account", "owner")).rejects.toThrow("Forbidden");
    await expect(send(landlord, "Old draft", "owner")).rejects.toThrow("tenant has changed");
    for (const client of [a, landlord]) {
      expect(await room(client)).toEqual([]);
      await expect(client.mutation(api.domain.write, {
        operation: "hideMessage", input: { messageId: old.id },
      })).rejects.toThrow("Forbidden");
    }
    await send(a, "New tenancy", "a");
    const newAlert = await queueAlert();
    expect(newAlert.userId).toBe("landlord");
    expect(newAlert.templateData.ctaUrl).toContain("/messages?place=" + encodeURIComponent(id));
    expect(await t.mutation(internal.emails.markSending, { deliveryId: oldAlert._id })).toBeNull();
    expect(await t.mutation(internal.emails.markSending, { deliveryId: newAlert._id })).toMatchObject({attempts:1});
    const message = await send(landlord, "New private message", "a");
    expect(await room(a)).toMatchObject([{ body: "New tenancy" }, { body: message.body }]);
    await a.mutation(api.domain.write, { operation: "hideMessage", input: { messageId: message.id } });
    expect(await room(a)).toHaveLength(1);
    expect(await room(landlord)).toHaveLength(2);
    await a.mutation(api.domain.write, { operation: "restoreMessage", input: { messageId: message.id } });
    expect(await room(a)).toHaveLength(2);
    const notices = await a.query(api.domain.read, { operation: "notifications", input: {} });
    expect(notices).toContainEqual(expect.objectContaining({ conversation: "/messages?place=" + encodeURIComponent(id) }));
    const history = { operation: "messages", input: { threadId: id + ":a" } };
    expect(await owner.query(api.domain.read, history)).toHaveLength(1);
    await expect(landlord.query(api.domain.read, history)).rejects.toThrow("Forbidden");
    const [other] = await b.query(api.domain.read, { operation: "places", input: { includeProspects: true } });
    expect(other.tenantId).toBe("");
    expect(other.roomTenantName).toBeUndefined();
    const [property] = await t.run(ctx => ctx.db.query("properties").collect());
    const rel = await t.run(ctx => ctx.db.query("propertyRelationships")
      .withIndex("by_property_user_type", q => q.eq("propertyId", property._id).eq("userId", "owner").eq("relationshipType", "tenant")).unique());
    expect(rel?.status).toBe("revoked");
    const overview = () => owner.query((api as any).propertiesV2.getWorkspaceOverview, { role: "tenant" });
    expect(await overview()).toEqual([]);
    await t.run(ctx => ctx.db.patch(rel!._id, {status:"active", revokedAt: undefined, validTo: undefined}));
    expect(await overview()).toEqual([]);
    await expect(owner.query((api as any).propertiesV2.getPrivate, { propertyId: property._id })).rejects.toThrow("Forbidden");
    expect(await a.query((api as any).propertiesV2.getPrivate, { propertyId: property._id })).toMatchObject({_id: property._id});
  });

  test("late landlord acceptance routes to the pending request without exposing enquiries", async () => {
    const { owner, landlord, a, b, id } = await setup(false);
    const request = await apply(a, id);
    const withdrawn = await apply(b, id);
    await b.mutation(api.workflow.decide, { applicationId: withdrawn, decision: "withdrawn", reason: "Moved" });
    const { token } = await owner.mutation(api.domain.write, {
      operation: "invitation",
      input: { placeId: id, email: "landlord@example.test", role: "landlord", scheduleDelivery: false },
    });
    const result = await landlord.mutation(internal.domain.acceptInvitationInternal, {
      token, subject: "landlord", email: "landlord@example.test",
    });
    expect(result.destination).toBe("/messages?place=" + encodeURIComponent(id) + "&request=" + encodeURIComponent(request) + "&workspace=landlord");
    const notices = await landlord.query(api.domain.read, { operation: "notifications", input: {} });
    expect(notices).toMatchObject([{ conversation: result.destination }]);
    expect(await landlord.query(api.domain.read, { operation: "threads", input: {} })).toEqual([]);
    await landlord.mutation(api.workflow.decide, { applicationId: request, decision: "approved", reason: "" });
  });

  test("paused listings reject new enquiries and approvals, approved terms stay fixed", async () => {
    const { t, owner, a, b, landlord, id } = await setup();
    await t.run(ctx => ctx.db.patch(id, { address: "Puławska 27/15" }));
    expect((await t.query(api.leases.getById, { id }))?.address).toBe("Puławska 27");
    const applicationId = await apply(a, id);
    const approve = () => landlord.mutation(api.workflow.decide, {applicationId, decision: "approved", reason: ""});
    await owner.mutation(api.workflow.publication, {listingId: id, published: false});
    expect((await owner.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications[0].nextAction).toBe('update_listing');
    expect((await a.query(api.workflow.activity, { workspace: 'tenant' }))[0].applications[0].nextAction).toBe('wait_for_listing');
    await expect(approve()).rejects.toThrow("published");
    await expect(b.mutation(api.domain.write, {operation:"createThread",input:{ placeId:id }})).rejects.toThrow("no longer available");
    await owner.mutation(api.workflow.publication, {listingId: id, published: true});
    await approve();
    await expect(owner.mutation(api.leases.deleteLease, {id})).rejects.toThrow("handover");
    await expect(owner.mutation(api.domain.write, {
      operation: "updatePlace", input: {placeId: id, updates: {rentPLN: 5000}},
    })).rejects.toThrow("active handover");
    expect((await t.query(api.leases.getById, { id }))?.monthlyRent).toBe(2000);
  });

  test("cancelling approval returns listing to availability", async () => {
    const { t, a, landlord, id } = await setup();
    const applicationId = await apply(a, id);
    await landlord.mutation(api.workflow.decide, {
      applicationId,
      decision: "approved",
      reason: "",
    });
    await landlord.mutation(api.workflow.decide, {
      applicationId,
      decision: "cancelled",
      reason: "Dates no longer work",
    });
    expect((await t.query(api.leases.getById, { id }))?.status).toBe(
      "AVAILABLE",
    );
  });
  test("owner can pause publication and requests are blocked", async () => {
    const { t, owner, a, id } = await setup();
    await owner.mutation(api.workflow.publication, {
      listingId: id,
      published: false,
    });
    expect(await t.query(api.leases.get, {})).toEqual([]);
    await expect(apply(a, id)).rejects.toThrow("not accepting");
    await expect(
      a.mutation(api.workflow.publication, { listingId: id, published: true }),
    ).rejects.toThrow("Forbidden");
  });
  test("advertising permission is separately confirmed by the landlord", async () => {
    const { t, owner, landlord, id } = await setup();
    await expect(
      owner.mutation(api.workflow.permission, {
        listingId: id,
        approved: true,
      }),
    ).rejects.toThrow("Forbidden");
    await landlord.mutation(api.workflow.permission, {
      listingId: id,
      approved: true,
    });
    expect(
      ((await t.query(api.leases.getById, { id })) as any)
        ?.advertisingPermission,
    ).toBe(true);
    expect((await t.query(api.leases.getById, { id }))?.status).toBe(
      "AVAILABLE",
    );
  });
  test("reports have durable receipts and are private to the reporter", async () => {
    const { a, b, id } = await setup();
    const receipt = await a.mutation(api.workflow.report, {
      listingId: id,
      reason: "The address does not match the photos.",
    });
    const mine = await a.query(api.workflow.myReports, {});
    expect(mine[0].id).toBe(receipt);
    expect(mine[0].status).toBe("received");
    expect(await b.query(api.workflow.myReports, {})).toEqual([]);
    await expect(b.query(api.workflow.reviewReports, {})).rejects.toThrow(
      "Forbidden",
    );
  });
});
describe("listing form and links", () => {
  test("required steps cannot be skipped and zero charges remain valid", () => {
    const d = {
      ...emptyListingDraft,
      city: "Warsaw",
      roomType: "Studio",
      district: "",
      address: "",
      squareMeters: "",
      monthlyRentPLN: "",
      czynszAdminPLN: "",
      depositPLN: "",
      availableDate: "",
      leaseEndDate: "",
      photos: [],
      landlordPhone: "",
    };
    expect(invalidListingStep(d)).toBe(1);
    Object.assign(d, { district: "Centre", address: "Test Street" });
    expect(invalidListingStep(d)).toBe(2);
    d.squareMeters = "25";
    expect(invalidListingStep(d)).toBe(3);
    Object.assign(d, {
      occupancyStatus: "occupied",
      monthlyRentPLN: "2000",
      czynszAdminPLN: "0",
      depositPLN: "0",
      availableDate: "2027-01-01",
      leaseEndDate: "2027-06-01",
    });
    expect(invalidListingStep(d)).toBe(4);
    Object.assign(d, {
      photos: ["photo"],
      landlordPhone: "+48 123 456 789",
      landlordEmail: "landlord@example.test",
    });
    expect(invalidListingStep(d)).toBeNull();
    d.landlordEmail = "bad-email";
    expect(invalidListingStep(d)).toBe(4);
    d.landlordEmail = "";
    d.landlordEmailPending = true;
    expect(invalidListingStep(d)).toBeNull();
    d.leaseEndDate = "2026-01-01";
    expect(invalidListingStep(d)).toBe(3);
  });
  test("landlord approval inbox has a stable localized route", () => {
    expect(parseRoute('/approvals', '', '').type).toBe('approvals');
    const polish = parseRoute('/pl/approval-inbox', '', '');
    expect(polish.type).toBe('approvals');
    expect(polish.locale).toBe('pl');
  });
  test("known monthly cost includes administration exactly once", () => {
    expect(
      knownMonthlyCost({ monthlyRentPLN: 2000, czynszAdminPLN: 350 }),
    ).toBe(2350);
    expect(knownMonthlyCost({ monthlyRentPLN: 2000, czynszAdminPLN: 350, billsMode: "fixed", fixedBillsPLN: 120 })).toBe(2470);
  });
  test("Convex listing IDs survive title slugs and Polish routes", () => {
    expect(
      parseRoute("/listing/j123abc-bright-room-in-warsaw", "", "").listingId,
    ).toBe("j123abc");
    expect(parseRoute("/pl/listing/j123abc-bright-room", "", "").locale).toBe(
      "pl",
    );
    expect(parseRoute("/listing/rel-waw-01-room", "", "").listingId).toBe(
      "rel-waw-01",
    );
  });
});

describe("privacy and preservation", () => {
  test("landlord invitation context is visible only to the intended verified recipient", async () => {
    const { t, owner, a, landlord, id } = await setup(false);
    const { token } = await owner.mutation(api.domain.write, {
      operation: "invitation",
      input: {
        placeId: id,
        email: "landlord@example.test",
        role: "landlord",
        locale: "pl",
        scheduleDelivery: false,
      },
    });
    expect(
      (await a.query((internal as any).workflow.invitationPreviewInternal, { token, subject: "a", email: "a@example.test" })).error,
    ).toBeTruthy();
    expect(
      await landlord.query((internal as any).workflow.invitationPreviewInternal, { token, subject: "landlord", email: "landlord@example.test" }),
    ).toMatchObject({ title: "Room", city: "Warsaw" });

    const expectedKey = `landlord-invitation:${await invitationKey(token)}`;
    const deliveries = (await t.run((ctx) => ctx.db.query("emailDeliveries").collect()))
      .filter((delivery) => delivery.idempotencyKey === expectedKey);
    expect(deliveries).toHaveLength(1);
    expect(deliveries[0]).toMatchObject({
      idempotencyKey: expectedKey,
      recipient: "landlord@example.test",
      template: "landlord_invitation",
      locale: "pl",
      status: "queued",
      templateData: {
        actorName: "owner",
        listingTitle: "Room",
        city: "Warsaw",
        ctaUrl: `https://relok8.online/pl/landlord?invite=${token}`,
      },
    });
  });
  test("optional floor is left unknown instead of inventing a floor", async () => {
    const { a: owner } = await setup();
    const { floor, ...withoutFloor } = listing;
    const id = await owner.mutation(api.leases.create, withoutFloor);
    expect(
      (await owner.query(api.leases.getById, { id }))?.floor,
    ).toBeUndefined();
  });
});

test('request creates a shared conversation',async()=>{const {owner,a,id}=await setup();await apply(a,id);const threads=await owner.query(api.domain.read,{operation:'threads',input:{}});expect(threads).toHaveLength(1);const messages=await owner.query(api.domain.read,{operation:'messages',input:{threadId:threads[0].id}});expect(messages[0].body).toContain('viewing');});

describe('One tenant home and conversation-only requests', () => {
  test('concurrent creates have a single winner, including paused listings', async () => {
    const t = convexTest(schema, modules);
    const client = t.withIdentity(ident('tenant'));
    const attempts = await Promise.allSettled([1,2].map(() => client.mutation(api.leases.create, listing)));
    expect(attempts.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    const home = await client.query(api.leases.myHome, {});
    expect(home?.owner).toBe(true);
    await client.mutation(api.workflow.publication,{listingId:home!.id,published:false});
    await expect(client.mutation(api.leases.create,listing)).rejects.toThrow(/already have a home/);
    expect((await client.query(api.leases.myHome,{}))?.status).toBe('PAUSED');
    expect((await client.mutation(api.leases.deleteLease, {id:home!.id})).success).toBe(true);
    expect(await client.query(api.leases.myHome,{})).toBeNull();
    expect(await client.mutation(api.leases.create,listing)).not.toBe(home!.id);
  });
  test('a listing without a linked landlord has no shared workspace', async () => {
    const { owner } = await setup(false);
    expect(await owner.query(api.leases.myHome,{})).toMatchObject({owner:true,landlordConnected:false,workspaceAvailable:false});
  });
  test.each(['listing', 'invitation'])('a second home cannot be assigned by handover over a current home from a %s', async source => {
    const {a,owner,landlord,id}=await setup();
    let previous;
    if (source === 'listing') {
      previous = await a.mutation(api.leases.create,{...listing,title:'Existing home'});
    } else {
      await landlord.mutation(api.profiles.startLandlordWorkspace, {});
      previous = await landlord.mutation((api as any).propertiesV2.createProperty, { kind:'apartment', title:'Existing home', city:'Lublin', addressLine1:'Another street 3' });
      const invitationId = await landlord.mutation((api as any).nativeTenancy.invite, { propertyId:previous, tenantEmail:'a@example.test', startDate:'2031-02-01', endDate:'2032-02-01', rentPLN:800, depositPLN:800 });
      await a.mutation((internal as any).nativeTenancy.acceptVerified, { invitationId, verifiedEmail:'a@example.test' });
    }
    const applicationId=await apply(a,id);
    await landlord.mutation(api.workflow.decide,{applicationId,decision:'approved',reason:''});
    for (const step of ['documents','deposit','keys'] as const) {
      for (const user of [owner,landlord,a]) {
        if(step==='keys' && user===a) continue;
        await user.mutation(api.workflow.confirm,{applicationId,step,confirmed:true});
      }
    }
    await expect(a.mutation(api.workflow.confirm,{applicationId,step:'keys',confirmed:true})).rejects.toThrow('already has a home');
    if (source === 'listing') expect((await a.query(api.leases.myHome,{}))?.id).toBe(previous);
    else expect((await a.query((api as any).nativeTenancy.myCurrentHome,{})).property.id).toBe(previous);
    expect((await owner.query(api.leases.myHome,{}))?.status).toBe('APPROVED');
  });
  test('applying and managing properties never populate a tenant home', async () => {
    const { t,owner,landlord,a,b,id } = await setup();
    const requestId = await apply(a,id);
    await apply(b,id);
    await expect(t.query(api.leases.myHome,{})).rejects.toThrow();
    for(const user of [a,b,landlord]) expect(await user.query(api.leases.myHome,{})).toBeNull();
    expect(await owner.query(api.leases.myHome,{})).toMatchObject({id,workspaceAvailable:true});
    const args = {workspace:'messages' as const};
    const [mine] = await a.query(api.workflow.activity,args);
    expect(mine.applications).toHaveLength(1);
    expect(mine.applications[0].threadId).toBe(id+':a');
    expect((await landlord.query(api.workflow.activity,args))[0].applications).toHaveLength(2);
    expect((await landlord.query(api.workflow.activity,{workspace:'properties'}))[0].applications).toHaveLength(0);
    expect((await owner.query(api.workflow.activity,args))[0].landlordPhone).toBeUndefined();
    const alerts = await t.run(ctx => ctx.db.query('domainRecords').filter(q=>q.eq(q.field('kind'),'notification')).collect());
    expect(alerts.some(n => n.ownerId==='owner' && n.data.conversation==='/messages?thread='+encodeURIComponent(id+':a'))).toBe(true);
    expect(alerts.some(n => n.ownerId==='landlord' && n.data.conversation==='/messages?place='+encodeURIComponent(id)+'&request='+encodeURIComponent(requestId)+'&workspace=landlord')).toBe(true);
  });
});
