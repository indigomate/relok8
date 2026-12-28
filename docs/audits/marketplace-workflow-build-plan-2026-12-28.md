# Relok8 marketplace workflow audit and build plan — 2026-12-28

## Scope and evidence

Read-only audit of the current checkout at `290f4c3`: public discovery and listing detail, tenant publishing, applications in Messages, landlord approval, three-party handover, Property DNA, notifications, and payment readiness. This is a source and test coverage audit, not an authenticated production walkthrough. The previous workspace audit reports a passing TypeScript/build check, 398 Vitest tests, a simulated handover smoke journey, and 34 public production routes; those checks were not rerun for this plan. See `docs/audits/tenant-landlord-workspace-2026-12-28.md` for the verification limits.

## First implementation slice

After the audit, the first build slice corrected the unconditional landlord and meldunek claims on listing detail, labeled author-reported meldunek in cards and filters, and translated the takeover explanation for Polish users. Catalog and copied detail URL now use the same public legacy-lease availability projection, including expired and malformed holds. Property DNA's legacy status mapping keeps held listings visible, and its public catalog now excludes conflicted properties just like its public detail query. `convex/marketplaceAudit.ts` provides a paginated, internal-only aggregate mismatch check for legacy leases and mapped listings.

`npm run check` passed with 401 tests, and the Chromium listing and handover smoke journeys passed. The reconciliation query has been exercised against test data but has not been run against live production data. This slice does not migrate the React marketplace to Property DNA or complete Milestones 1–5. There has been no production deployment for this slice.

## Application timeline implementation

The next build slice adds an `applicationEvents` history scoped to each application. Request, landlord decision, automatic competing-request decline, participant confirmation, completion, and expiry are recorded in the same Convex transaction as the state change. A paginated hourly job persists expiry and creates one in-app alert for the applicant. Existing applications get a minimal, clearly derived history from their stored timestamps and current status; no historical actions are invented.

`workflow.activity` projects only the events belonging to applications the current role may already see and returns a role-specific next action. Messages shows that action and a collapsible history inside the conversation. The landlord still sees the portfolio review flow; the applicant and outgoing tenant stay in their own conversation. An expired request is no longer overwritten as a decline when another applicant is approved.

TypeScript, 404 Vitest tests, and the production build passed for this slice. Listing and handover Chromium journeys passed, including a 390px application dialog check. Live authenticated production sessions and the hourly cron have not been exercised. The housing terms and release work followed in later slices. No production deployment has occurred.

## Housing terms implementation

The application dialog now shows the advertised rent, administration, utilities mode, deposit, proposed takeover date, lease end, notes, and known monthly cost. The applicant must explicitly review those terms. The request sends a deterministic version of the terms shown in the UI; the server rejects it if the listing changed before submission. The application stores the exact reviewed snapshot and version. Messages compares that snapshot with the current listing, shows both when they differ, and lets only the applicant reconfirm the current version. Landlord approval is blocked until reconfirmation and records the agreed version. Older active applications without a snapshot require review before approval. Usage-based or unknown utilities are never presented as a known amount.

TypeScript, 406 Vitest tests, and the production build passed, including tests for stale UI submissions, changed terms, old applications, and role permissions. The Chromium handover journey was rerun for this slice. No live production accounts or external delivery have been exercised, and no production deployment has occurred.

## Follow-through foundation

Messages now shows the role-specific next action and a suggested follow-up time, explicitly framed as a product reminder rather than a contractual deadline. An hourly, paginated Convex job can create one in-app reminder per participant and action, linked to the correct private conversation. It is off by default and requires `WORKFLOW_REMINDERS_ENABLED=true` for a staged rollout. It queues a localized email only when the recipient has not disabled listing reminders. Email delivery rechecks the application state, role, current action, timing, recipient address, and preference; changed or closed requests are suppressed before sending. Onlo's account summary and in-conversation context use the same scoped next-action projection, without copying private address or unit details into the summary. Listing Onlo now reads the public listing endpoint, while conversation Onlo uses the canonical availability selector; neither receives private unit details. Existing manual Messages and handover controls remain available if Onlo fails.

The new reminder job and email delivery are covered by disabled-flag, idempotency, cancellation, role isolation, opt-out, and stale-action tests. TypeScript, 409 Vitest tests, the production build, and the Chromium handover journey passed. WhatsApp workflow reminders are not enabled: the existing WhatsApp consent covers apartment digests and new messages, and a separate explicit opt-in plus approved Meta template are required before that channel can carry application follow-ups. Quiet-hour scheduling for workflow email is also pending. Live cron execution, provider delivery, authenticated production sessions, and a staged production rollout remain unverified. No production deployment has occurred.

## What works today

1. A signed-in tenant can create one home listing, connect a landlord, and publish or pause it. Public listing queries hide expired and inactive listings (`convex/leases.ts`, `src/App.tsx`).
2. A signed-in prospect requests a takeover in Messages. The landlord can approve or decline, and the outgoing tenant, landlord, and incoming tenant confirm documents, deposit arrangements, and keys in order (`convex/workflow.ts`, `src/components/ConversationApplications.tsx`). Approval closes the listing to other applicants and handover transfers the property relationship.
3. Permission to advertise is a separate landlord action; a confirmed-permission badge appears only when the stored value is true (`convex/workflow.ts`, `src/components/ListingCard.tsx`, `src/pages/ListingDetailPage.tsx`).
4. The newer Property DNA model separates property, tenancy, listing, and role relationships. Legacy lease mutations sync into it (`convex/schema.ts`, `convex/lib/propertySync.ts`). The previous audit found server-enforced tenant/landlord separation, including the verified dual-access test account.
5. In-app, email, and opt-in WhatsApp alerts exist. Scheduled jobs release expired holds, remind owners about listing expiry, and deliver message summaries (`convex/crons.ts`, `convex/emailAutomation.ts`, `convex/whatsapp.ts`). Payments remain deliberately disabled (`convex/payments.ts`).

## Findings against the five marketplace goals

| Goal | Current gap and evidence | Priority |
| --- | --- | --- |
| Listing trust | The detail FAQ says the current tenant has already cleared the room with the landlord and promises a signed agreement and meldunek (`src/pages/ListingDetailPage.tsx`), even when advertising permission is false or unknown. The actual permission badge is conditional. Property verification exists in Property DNA but is not part of the current public listing projection (`convex/propertiesV2.ts`, `src/App.tsx`). These are different assertions and need distinct labels. | P0: correct claims before adding trust badges. |
| Application status | Status, expiry, decision reason, and three-party confirmations are stored and shown in each conversation. `workflow.activity` returns `events: []` despite writing workflow and property audit events (`convex/workflow.ts`). There is no single durable, user-facing application history or role-specific next-action contract. | P1 |
| Accurate availability | The marketplace reads legacy `leases.get`; Property DNA has a separate `propertyListings` catalog that the React marketplace does not call (`src/App.tsx`, `src/lib/convex/client.tsx`, `convex/propertiesV2.ts`). Legacy status and hold state can be projected differently: the public query treats an expired hold as available before the reaper writes it, while Property DNA maps only `AVAILABLE` to published (`convex/leases.ts`, `convex/lib/propertyIdentity.ts`). Occupancy is author reported and the proposed move-in date is not a guarantee (`src/utils/leaseTiming.ts`). | P0/P1 |
| Decision-ready terms | Detail shows monthly known cost, deposit, bills mode, dates, and proposed takeover timing (`src/pages/ListingDetailPage.tsx`). The application request stores a message, not a versioned snapshot of the advertised housing terms (`convex/workflow.ts`). Approval stores a snapshot of planned platform pricing, while listing edits are blocked only after approval. Applicants need an explicit review of material terms and changed terms before landlord decision. | P1 |
| Reliable follow-through | Event alerts and expiry reminders exist, but there is no shared `next action / owner / due date` projection for all three participants. Notifications can link back to Messages, yet reminders for stalled approvals and handover stages are not modeled as a unified workflow (`convex/workflow.ts`, `convex/emailAutomation.ts`, `src/pages/MessagesPage.tsx`). | P2 |

## Product contract before coding

- The public marketplace is for discovery; My Place is the tenant's home; Messages owns applications and handover; the landlord workspace owns landlord decisions and portfolio management. No separate My Applications page.
- A listing author, an advertising-permission grant, property verification, and approval of an applicant are four different facts. Never collapse them into a single “verified” badge. Show the source and status of each fact where it affects a decision.
- Occupied, available from a proposed date, temporarily held, landlord approved, paused, expired, and handed over must have one server-defined meaning. A proposed move-in date must not be presented as confirmed vacancy.
- A tenant sees their own listing and tenancy. A landlord sees only linked properties and permitted applications. The verified `judymissi@gmail.com` test account may enter both funnels, with each query still restricted by its relationship. Existing private unit and tenancy data remain out of public listing projections.
- Onlo can summarize sourced facts and draft communication, but cannot invent permission, availability, contract terms, payment status, or send invitations/commit decisions without an explicit user action.
- Launch pricing remains informational. No checkout, escrow, or payment status claim until a licensed provider and legal/compliance path are in place.

## Self-build sequence

### Milestone 0 — Correct trust claims and measure baseline

Change the unconditional landlord/contract/meldunek copy on listing detail to conditional, factual text. Distinguish “author reported” from “landlord confirmed” in detail and cards. Capture the current route-to-query and role-to-permission matrix in tests. Add a reconciliation script or read-only query that counts mismatches between legacy leases and their mapped Property DNA listings by status, terms, permission, and occupancy; do not make a migration based on assumptions.

**Done when:** No public claim exceeds its stored evidence; paused, expired, transferred, unapproved, and unverified fixtures render accurately in English and Polish; a mismatch report exists for the current dataset without exposing private fields.

### Milestone 1 — Canonical availability and listing projection

Define a server-side listing state selector used by catalog, detail, My Place, Messages, notifications, and Onlo. Keep the existing IDs/routes while the legacy marketplace transitions toward Property DNA. Reconcile hold expiry, publication, landlord approval, occupancy, and lease dates in that selector. Decide explicitly whether pending/held listings can accept requests; apply the same rule in the query, mutation, and UI. Make Property DNA sync and public projection tests prove equivalent states during the migration.

**Done when:** A state-table test covers every listing transition and midnight/time-zone boundary; catalog and copied detail URL agree; a mutation rejects requests that the UI says are unavailable; one home/one tenant ownership and landlord permission tests still pass.

### Milestone 2 — Application history and next action in Messages

Persist a structured application event for request, withdrawal, expiry, decision, cancellation, each handover confirmation, and completion. Build a single role-scoped timeline/next-action projection and render it inside the relevant conversation. Keep the landlord's multi-applicant overview, while an applicant and outgoing tenant see only their own thread. Add an explicit expired state transition so the history and notification logic do not depend solely on `Date.now()` at read time.

**Done when:** Each party sees an accurate chronological history and one actionable next step; refresh, retries, and duplicate requests do not create duplicate events; revoked participants cannot see or mutate private history; mobile and keyboard flows work.

### Milestone 3 — Confirmed housing terms

Record a versioned snapshot of rent, administration charge, utilities mode/estimate, deposit, proposed start, lease end, and takeover conditions when a request is made. Show a compact breakdown in listing detail and conversation. If the owner changes a material field while requests are open, mark those requests as needing reconfirmation before a landlord can approve. After approval, preserve the agreed snapshot and continue blocking silent listing-term edits. Keep the planned platform fees separate from housing costs.

**Done when:** An applicant can compare advertised and current terms; the landlord's decision references a specific version; missing/usage-based utilities are labeled unknown or estimated, never included as a known total; approvals cannot silently use stale terms.

### Milestone 4 — Follow-through and Onlo grounding

Generate role-specific in-app next actions and due dates from the same application state. Add idempotent, preference-aware email and opt-in WhatsApp reminders for stalled landlord review, pending participant confirmations, and dates needing renewal. Link to the exact conversation/application. Ground Onlo's answers in the canonical projection and include uncertainty and provenance. All outgoing communication and approvals remain user controlled.

**Done when:** Reminders have delivery keys, retry logs, cancellation on state change, and no cross-role or private-address leakage; a failed AI call leaves the manual workflow usable; notification preferences and quiet-hour behavior are tested.

### Milestone 5 — Release and observe

Instrument anonymous-to-message, message-to-application, application-to-decision, decision-to-handover, time to decision, stale listings, and notification delivery. Roll out the new projection and UI behind a reversible flag. Compare old/new results on the same fixtures, then run authenticated journeys with separate tenant, applicant, and landlord accounts and the dual-role test account. Release production only after the stage checks pass and the rollout is approved.

**Done when:** No unexplained state or count divergence remains; tenant and landlord data isolation tests pass; desktop/mobile, accessibility, Polish/English, network failure, email failure, and manual fallback checks pass; production telemetry has a rollback threshold and owner.

## Quality gate for every milestone

Run TypeScript, unit/integration tests, and production build (`npm run check`), plus the relevant listing/handover smoke scripts. Add tests for the changed state transitions, permissions, privacy redaction, and failed/duplicate delivery. Review 390px mobile layout, keyboard focus, screen-reader labels, reduced motion, and both locales. Do a UI self-audit against the Relok8 marketplace design system. Fix critical regressions before advancing. Use an authenticated staging journey for actions the simulated smoke cannot prove.

## Decisions and limits

The recommended first implementation slice is Milestones 0–1, because misleading claims and inconsistent availability undermine every later workflow. Tenant-led takeovers remain the current live path; landlord-direct rental inventory should use the same property/listing contract once its own application and handover rules are specified. The current checkout does not prove signed-in production behavior, live message/email delivery, or real user comprehension. Do not treat this plan as a production test or as approval to activate payments.
