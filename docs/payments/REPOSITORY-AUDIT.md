# Relok8 Pay repository audit

**Phase:** R8-PAY-00

**Audit date:** 2 December 2026

**Repository:** `indigomate/relok8`

**Audited branch:** `development/r8-platform-foundation`

**Audited commit:** `302eb03dfb017b81780e429a701eef9799981672`

**Decision:** payment implementation must not begin until the blockers in this document are resolved or explicitly accepted for sandbox-only work.

This is an engineering audit, not legal, tax, accounting, or payment-provider approval. It describes the repository and the official provider material available on the audit date. It does not authorize production payments.

## 1. Executive finding

Relok8 has a tested marketplace and takeover workflow, a deliberately disabled payment boundary, and an additive Property V2 foundation. It does **not** yet have a financial ledger, rental-obligation engine, Stripe adapter, payment webhook, subscription engine, connected-account model, reconciliation system, or production-ready financial UI.

The safest implementation sequence is:

1. keep production payments hard-disabled;
2. make Property V2 and tenancy lifecycle records authoritative before billing from them;
3. add an isolated deterministic mock financial domain;
4. prove integer pricing, idempotency, authorization, event ordering, reconciliation, refunds, and disputes with synthetic data;
5. validate the Stripe Connect configuration and landlord eligibility with Stripe in an adult-administered sandbox;
6. add Stripe sandbox adapters only after the domain is provider-independent;
7. require separate legal, tax, consumer-protection, security, provider, and production-operations approval before any live-mode work.

## 2. Working-tree evidence

The repository was not clean at the start of R8-PAY-00. These pre-existing changes belong to the earlier translation, route, and legal audit and were preserved:

- `convex/services.ts`
- `scripts/smoke-public-routes.mjs`
- `services/opus-mt/app/translator.py`
- `services/opus-mt/tests/test_translator.py`
- `src/App.tsx`
- `src/components/CookieBanner.tsx`
- `src/hooks/useLiveTranslations.ts`
- `src/pages/LegalTermsPrivacyPage.tsx`
- `tests/translation.test.ts`
- `tests/ui-states.test.ts`
- `tests/workflow.test.ts`
- untracked `convex/lib/translationQuality.ts`
- untracked showcase documents under `docs/`

R8-PAY-00 adds documentation only. It does not alter payment execution, schema, pricing, production records, or deployment configuration.

## 3. Stack and runtime

| Layer | Current implementation | Audit status |
| --- | --- | --- |
| Client | React 19, TypeScript, Vite 8, Tailwind 4 | Operational |
| Canonical backend | Convex | Operational for current marketplace workflows |
| Identity | Clerk with Convex authentication | Operational; payment-specific roles and agreements are missing |
| Deployment | Vercel frontend plus Convex deployment through `scripts/vercel-release.mjs` | Operational; production is restricted to `main` and a production deploy key |
| Email | Resend with signed webhook, queue, suppression, and idempotency records | Operational in code; environment delivery must be separately verified |
| WhatsApp | Meta webhook and consent-based delivery ledger | Implemented; provider readiness depends on production credentials/templates |
| AI | Gemini-backed Onlo plus bounded tools and RAG | Operational for non-financial assistance |
| Translation | Opus-MT service | Operational with a pre-existing quality fix pending commit |
| Payments | No Stripe SDK, no Stripe environment variables, disabled Convex endpoints | Safely disabled |

Node is pinned to 24.x. The audit ran with Node `v24.22.1` and npm `11.9.0`.

## 4. Frontend routes and component relationships

`src/utils/router.ts` defines 26 route types with English and Polish prefixes. The payment-relevant surface is:

```text
Explore / listing detail
  -> Messages
  -> Takeover application
  -> My Place / landlord approval inbox
  -> Three-party handover confirmations

My Place
  -> listing author view
  -> applicant view
  -> landlord review view
  -> landlord invitation and advertising permission
```

Current dashboard behavior is implemented mainly by `PlacePage` and `TakeoverProgress`. The legacy `LandlordDashboard` component is only a wrapper and, in the pre-existing working-tree change, its route is being consolidated onto `PlacePage`. This consolidation is directionally correct, but the financial dashboard must be a set of permission-aware views over canonical financial records, not another parallel dashboard data model.

No route currently exposes a real checkout, payment history, subscription, statement, connected-account onboarding, reconciliation, or financial administrator view.

## 5. Convex data inventory

### Operational marketplace records

- `leases`: current production listing and takeover parent. Despite its name, it mixes listing, occupancy, landlord contact, lock, and handover state.
- `domainRecords`: generic storage for applications, messages, threads, invitations, notifications, settings, and workflow events.
- `profiles`: application profile and consent preferences synchronized with Clerk.
- `favorites`, `inquiries`, `uploads`: supporting listing records.
- email and WhatsApp delivery/event/suppression tables: durable notification infrastructure.
- Onlo knowledge, session, message, preference, run, and draft tables: AI infrastructure.

### Property V2 records

- `properties`
- `propertyRelationships`
- `tenancies`
- `tenancyParties`
- `propertyListings`
- `legacyEntityMappings`
- `migrationRuns`
- `auditEvents`

Property V2 is additive and tested, but is not yet the write path for production listings or handovers. `propertyMigration.backfillLease` can create one property, tenancy, listing, relationships, and audit event from a legacy lease. It detects a duplicate address as a conflict and does not grant a relationship to an email-only landlord. These are sound migration controls.

The migration currently models each legacy lease as a `rental_unit`; parent building/apartment relationships and a complete multi-room creation workflow are not implemented. There is also no production orchestration for migration runs, no V2 tenancy write lifecycle, and no cutover or rollback runner.

### Legacy financial-shaped records

- `reservations` contains a required `stripePaymentIntentId`, amount, status, and add-ons.
- `escrowTransactions` contains a PLN amount, an optional Stripe PaymentIntent ID, and escrow-oriented statuses.

These records must **not** become the new financial source of truth. They predate the selected commercial model, use ambiguous status strings, lack provider-event evidence and ledger entries, and imply custody/escrow that Relok8 must not provide. They should be quarantined as legacy records and migrated only through an explicit, reversible mapping if any real historical rows exist.

## 6. Current workflows

### Listing and landlord authorization

- Listing creation requires authenticated ownership, valid money/date fields, owned uploads, a landlord phone number, and either a landlord email or an explicit pending-email state.
- A landlord invitation is bound to the intended verified Clerk email, expires after seven days, and cannot be replayed.
- Advertising permission is a separate landlord action.
- Public listing projections remove ownership, landlord contact, private place state, lock holder, and reservation name.

### Application and approval

- `workflow.request` creates a unique active application and associated conversation.
- `workflow.decide` enforces landlord authorization, prevents a second approved application, updates competing requests, snapshots the existing 49 PLN + 49 PLN proposal, and notifies participants.
- The applicant can read a fee quote only after approval. The quote explicitly reports `charged: false` and `checkoutEnabled: false`.

### Handover and tenancy replacement

- Documents, deposit arrangement, and keys are each confirmed by the outgoing tenant, landlord, and applicant in sequence.
- Completion marks the application `completed` and the legacy lease `TRANSFERRED`.

This is useful evidence but is not yet a complete billing lifecycle. It does not atomically create the successor `tenancy`, end the prior `tenancy`, assign V2 tenancy parties, record explicit fee acceptance, or create a confirmed move-in event. Financial billing must not infer these facts from a legacy status string alone.

## 7. Authentication and authorization

Verified controls include:

- private Convex reads and writes require Clerk identity;
- self, owner, landlord, admin, thread participant, and notification recipient checks are server-side;
- Property V2 permissions require an active, unexpired, non-revoked relationship containing the requested permission;
- email-only landlord matching requires a verified Clerk email;
- profile writes cannot self-grant verification or a privileged role;
- signed Clerk lifecycle events are idempotent and do not resurrect deleted accounts;
- signed Resend and WhatsApp webhook handlers validate signatures and bound payload sizes;
- payment methods fail closed.

Payment-domain gaps:

- no financial permissions such as `view_financials`, `manage_billing`, `manage_connected_account`, or `reconcile_payments`;
- no billing-account ownership model independent of UI roles;
- no agreement/consent records for the tenant fee, landlord subscription, or optional management;
- no immutable authorization snapshot on each obligation or provider action;
- no admin financial role separation or dual-control policy;
- no financial-data retention or erasure policy.

## 8. Onlo boundary

Onlo currently uses deterministic intent routing, allowlisted read tools, bounded evidence, citations, confidence labels, account-bound sessions, and redaction of listing-authored contact fields. It does not have payment tools.

The future financial extension must remain read-only. Deterministic backend functions may calculate and retrieve authorized values; Onlo may explain those values. Onlo must never create a checkout, alter an obligation, change a beneficiary, approve a refund, or decide a dispute.

## 9. Payment code status

`convex/payments.ts` is intentionally minimal:

- `getLaunchPricing` returns the 49 PLN + 49 PLN proposal and `checkoutEnabled: false`.
- `getReservationQuote` is approval-gated and applicant-owned.
- all write/action endpoints throw `Payments are not enabled`.

`src/config/pricing.ts` is a shared compile-time constant. Approval snapshots preserve the offered amounts, which is good, but the configuration is not a versioned backend pricing source. The new financial domain needs immutable `pricingVersions` with effective dates, product codes, minor-unit amounts, basis points, environment, approval status, and retirement state.

There is no Stripe dependency, key, webhook secret, adapter, customer/account reference, checkout session, subscription, provider event, ledger, settlement, refund, dispute, reconciliation, statement, or financial metric implementation.

## 10. Canonical source-of-truth decision

| Event or entity | Current record | R8-PAY canonical record | Required transition |
| --- | --- | --- | --- |
| Property identity | `leases`; additive `properties` | `properties` | Complete V2 migration/cutover before financial activation |
| Rentable unit | implicit in `leases`; V2 `properties.kind` | child `properties` rental unit | Add explicit parent/unit workflows |
| Listing | `leases` | `propertyListings` | Preserve history; do not make listing ID the financial parent |
| Tenancy | legacy lease/place state; additive `tenancies` | `tenancies` + `tenancyParties` | Add successor tenancy transaction and end prior tenancy atomically |
| Application approval | `domainRecords(kind=application)` | application record plus immutable approval event | Preserve as eligibility evidence, not proof of payment |
| Tenant fee acceptance | missing | `billingAgreements` | Add explicit disclosed acceptance after approval |
| Landlord subscription acceptance | missing | `billingAgreements` | Add explicit scope, price version, start and cancellation terms |
| Billable rental period | missing | `rentalObligations` | Generate deterministically from the canonical tenancy |
| Relok8 service invoice | missing | `serviceInvoices` + `invoiceLineItems` | Keep separate from rent obligations |
| Checkout attempt | disabled | `paymentAttempts` | Backend-generated amount, payer, beneficiary, currency and idempotency key |
| Provider event | missing | `providerEvents` | Append-only, signature-verified and idempotent |
| Financial movement | missing | `ledgerEntries` | Append-only balanced entries; corrections use compensating entries |
| Settlement/payout | missing | `settlementRecords` | Never infer payout from payment success |
| Reconciliation | missing | `reconciliationRecords` | Compare expected and verified provider evidence |
| Refund/dispute | missing | `refundRecords` / `disputeRecords` | Event-driven state machines with audit evidence |
| Financial metrics | founder documents and page analytics | `financialMetricSnapshots` derived from canonical records | Keep sandbox, historical, actual, and forecast categories separate |

## 11. Operational, partial, disabled, duplicated, and missing systems

| Classification | Systems |
| --- | --- |
| Operational | listing publication, owned photo upload, public listing projection, messaging, applications, landlord invitation, advertising permission, application decisions, handover confirmations, Clerk identity, email queue/webhook/suppression, consent-based WhatsApp ledger, Onlo non-financial tools |
| Partial | Property V2 migration/read API, legacy-to-V2 mapping, workflow audit events, revenue funnel measurement, production observability, backup/restore evidence |
| Disabled by design | all payment mutations/actions, checkout, escrow, live Stripe execution |
| Duplicated or transitional | `leases` vs `listings` vs `propertyListings`; legacy `reservations`/`escrowTransactions`; legacy takeover mutations vs canonical `workflow` mutations; generic `domainRecords` vs typed V2 records; legacy dashboard wrapper vs `PlacePage` |
| Missing | versioned pricing, billing accounts/agreements, obligations, invoices, payment attempts, provider references/events, ledger, settlement, reconciliation, refunds, disputes, financial audit log, statements, financial notifications, financial metrics, admin control center, scenario engine, Stripe sandbox adapters, financial Onlo tools |

## 12. CI/CD and deployment controls

- GitHub Actions runs `npm ci` and `npm run check` for development pushes and pull requests to `main`.
- Vercel preview builds cannot deploy Convex.
- Vercel production deployment requires production environment, the `main` branch, required variables, and a `prod:` Convex deploy key.
- Current deployment configuration does not contain a financial-production kill switch because no financial adapter exists yet.

Before a Stripe adapter is added, CI must gain explicit tests that fail if live keys, live-mode provider objects, or production financial execution are enabled. Financial changes must not deploy directly to production.

## 13. Baseline validation

Executed on 2 December 2026:

| Check | Result |
| --- | --- |
| TypeScript (`tsc --noEmit`) | Passed |
| Vitest | 26 files, 272 tests passed |
| Vite production build | Passed; main bundle 397.41 kB / 119.22 kB gzip |
| Opus-MT pytest | 9 passed; one Starlette/httpx deprecation warning |
| `git diff --check` | Passed |
| Production dependency audit | **Failed: 6 high-severity paths** |

The dependency finding is GHSA-37g9-w4hg-h9qr: `ws` versions below 8.23.0 can be exhausted by unbounded automatic pong responses. Installed paths include Convex `ws@8.21.0` and Google GenAI `ws@8.22.0`. npm's automatic `--force` proposal would downgrade Convex to 1.31.7 and must not be used. The latest inspected Convex release still declares `ws@8.21.0`; remediation needs a tested upstream upgrade/override decision and a clean audit before payment work can be considered release-ready.

## 14. R8-PAY-00 blockers and risks

### Blocking before financial implementation is merged

1. Resolve the high-severity `ws` dependency advisory without a blind forced downgrade.
2. Decide and execute the Property V2 cutover plan; do not bill directly from legacy `leases`.
3. Confirm Stripe Connect account eligibility for the intended Polish landlord population. Stripe's Poland agreement says account applicants must be businesses, including sole proprietors, or nonprofits; an ordinary private landlord cannot be assumed eligible.
4. Obtain provider confirmation that the selected direct-charge configuration supports the intended account configuration, fee responsibility, payment methods, and Poland use case.
5. Define approved policies for refunds, disputes, cancellation, proration, failed collections, tenancy changes, and support.
6. Obtain Polish/EU legal, tax, consumer-protection, privacy, and accounting review of each product and disclosure.

### Blocking before production activation

- independent payment-security review and penetration test;
- adult-controlled Stripe account administration and provider onboarding;
- test-mode acceptance with synthetic accounts only;
- verified backup and restore runbook;
- monitoring, alerting, incident ownership, and reconciliation operations;
- production secret management and rotation procedure;
- signed release approval confirming that live execution is intentionally enabled.

## 15. Official provider evidence reviewed

- [Stripe direct charges](https://docs.stripe.com/connect/direct-charges.md?platform=web&ui=stripe-hosted)
- [Stripe destination charges](https://docs.stripe.com/connect/destination-charges.md?platform=web&ui=stripe-hosted)
- [Connected-account responsibilities](https://docs.stripe.com/connect/accounts-v2/connected-account-configuration)
- [Connect integration recommendations](https://docs.stripe.com/connect/integration-recommendations)
- [Stripe webhooks](https://docs.stripe.com/webhooks)
- [Stripe Poland pricing](https://stripe.com/en-pl/pricing)
- [Stripe Connect Poland pricing](https://stripe.com/en-pl/connect/pricing)
- [Stripe global availability](https://stripe.com/global)
- [Stripe Services Agreement — Poland](https://stripe.com/legal/ssa/pl)

## 16. Rollback

R8-PAY-00 changes documentation only. Rollback is deletion of the new files under `docs/payments/`; no database, provider, deployment, or production state is modified.
