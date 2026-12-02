# Relok8 Pay architecture decision record

**Status:** accepted for deterministic mock and Stripe sandbox design; not approved for production

**Date:** 2 December 2026

**Phase:** R8-PAY-00

## Context

Relok8 needs a coherent financial operating layer connected to persistent properties and successive tenancies. Convex remains the canonical application backend. Stripe is the only selected external payment provider, but live Stripe execution is prohibited until separate approval.

The existing application already has landlord approval, takeover completion, proposed 49 PLN fees, and a Property V2 model. It does not have an authoritative financial domain. Legacy `reservations` and `escrowTransactions` are not suitable foundations.

## Decisions

### ADR-001 — Convex owns the financial business state

Convex will own pricing versions, agreements, obligations, service invoices, attempts, provider references/events, ledger entries, settlements, reconciliation, refunds, disputes, audit events, notifications, and metric snapshots.

Stripe is authoritative for Stripe-side facts such as Checkout Session, PaymentIntent, Charge, Balance Transaction, Invoice, Subscription, Refund, Dispute, Transfer, and Payout status. A provider event never directly replaces a Relok8 business record; it is verified, stored idempotently, and reconciled into the canonical state machine.

### ADR-002 — Property V2 and tenancy records are the financial parents

Every financial record must reference a canonical property and, where applicable, a rental unit and tenancy. Listings are acquisition records and must not become the permanent financial parent.

The outgoing tenancy and incoming tenancy remain separate. Ending or replacing a tenant closes future obligation generation for the old tenancy; it does not transfer debt or history to the incoming tenant.

### ADR-003 — Provider-neutral domain before Stripe adapters

The domain will use a narrow provider interface and a deterministic mock implementation first. Stripe adapters will translate provider objects into provider-neutral events. The business state machines, calculations, permissions, and ledgers must operate with no Stripe credentials.

```text
React UI
  -> authenticated Convex command/query
    -> financial policy + authorization
      -> canonical Convex records
      -> provider adapter (mock or Stripe sandbox)

Stripe/Mock event
  -> signed/verified event endpoint
    -> append-only providerEvents
      -> idempotent state transition
        -> ledger + reconciliation + notifications
```

### ADR-004 — Direct charges are the conditional rent-payment candidate

For Relok8 Pay rent collection, the preferred sandbox candidate is a Stripe Connect **direct charge** on the connected landlord/operator account, with:

- Stripe collecting its payment fee from the connected account;
- Relok8 collecting only the 150-basis-point application fee;
- Stripe responsible for connected-account negative balances where supported;
- provider-hosted Checkout;
- Stripe-hosted or embedded onboarding;
- no raw bank or identity-document collection by Relok8.

This matches the desired economics better than destination charges. Stripe documents that destination charges debit the platform for processing fees, refunds, and chargebacks, so destination charges are rejected for the initial Option A sandbox unless the commercial model is changed and separately approved.

This decision is conditional, not final provider approval. Direct charges have limited platform-level visibility, are recommended with full Dashboard access, and require connected-account-scoped retrieval. Relok8 must prove reconciliation and reporting in sandbox. Stripe must confirm the intended Poland account configuration and landlord eligibility.

### ADR-005 — Platform subscriptions are separate from rent collections

The landlord allocation subscription and optional property-management subscription are Relok8 service charges, not rent. Stripe Billing may manage these platform subscriptions. Their invoice lines must preserve tenancy-level provenance while producing one landlord invoice where supported.

Rent obligations remain Convex-administered and must not automatically become Stripe Billing subscriptions.

### ADR-006 — Append-only financial history

Provider events, financial audit events, and ledger entries are append-only. Corrections create compensating entries and explicit state transitions. Historical financial records are never silently rewritten.

### ADR-007 — Backend-only amounts and beneficiaries

The client sends identifiers and user choices, never authoritative prices, fees, currency, beneficiary, or settlement amounts. The backend resolves the active pricing version, agreement, tenancy, landlord billing account, and provider account; calculates all minor-unit amounts; and creates an idempotency key.

### ADR-008 — Production execution remains structurally disabled

The first implementation must support only `mock` and `stripe_test`. A separate compile/runtime gate must reject `stripe_live` even if a live-looking key is accidentally configured. Live mode requires a later reviewed change, not an environment-variable flip alone.

### ADR-009 — Onlo is read-only for financial data

Onlo can call authorized deterministic read tools and explain their output. It cannot initiate a payment, modify an obligation, change a beneficiary, authorize a refund, decide a dispute, or reveal unrelated financial records.

## Financial boundaries

### Proposed aggregate relationships

```text
billingAccount (user/operator, environment)
  -> connected provider references
  -> billingAgreements
  -> serviceInvoices

property
  -> rental units
    -> successive tenancies
      -> tenancy parties
      -> billingAgreements
      -> rentalObligations (one per period)
        -> paymentAttempts
        -> ledgerEntries
        -> settlementRecords
        -> reconciliationRecords
        -> refundRecords / disputeRecords
```

### Proposed records

The exact schema will be designed in R8-PAY-01. The minimum concepts are:

- `billingAccounts`
- `billingAgreements`
- `pricingVersions`
- `rentalObligations`
- `serviceInvoices`
- `invoiceLineItems`
- `paymentAttempts`
- `providerReferences`
- `providerEvents`
- `ledgerAccounts`
- `ledgerEntries`
- `settlementRecords`
- `reconciliationRecords`
- `refundRecords`
- `disputeRecords`
- `financialAuditEvents`
- `billingNotifications`
- `financialMetricSnapshots`

Required indexes will cover provider object/type/environment, landlord portfolio, tenant history, property/unit/tenancy, billing period, obligation status, invoice status, reconciliation status, notification deduplication, and immutable idempotency keys.

## Money model

- All money uses integer minor units.
- PLN values are grosze.
- Percentages use integer basis points.
- Relok8 Pay service fee: 150 basis points.
- Commission calculation: `round(rentMinor * 150 / 10_000)` using a documented integer rounding function.
- Tenant total: `rentMinor + commissionMinor`.
- Actual processor expense comes from verified provider financial records, not from an estimate.
- Landlord settlement is `tenantTotal - commission - actualProcessorExpense`, subject to separately recorded provider costs and adjustments.

The illustrative 1.5% + 1 PLN card estimate is permitted only as an estimate and must be labeled as such. It is not a ledger fact.

## State machines

### Agreement

```text
draft -> presented -> accepted -> active -> cancelled/expired
```

No obligation or subscription is created from a draft or merely presented agreement.

### Rental obligation

```text
scheduled -> due -> payment_pending -> paid
              |          |             -> partially_refunded/refunded/disputed
              |          -> failed/expired/cancelled
              -> waived/cancelled (approved policy only)
```

### Payment attempt

```text
created -> checkout_open -> processing -> succeeded
     |          |              |       -> failed
     |          -> expired/cancelled
     -> rejected
```

A browser redirect cannot transition an obligation to `paid`. Only verified provider evidence can do so.

### Connected account readiness

```text
not_connected -> onboarding_incomplete -> verification_pending -> test_ready
                                             |                    |
                                             -> restricted        -> restricted/disabled
```

No test-readiness state can enable live charging.

### Settlement

```text
not_applicable/pending -> funds_available -> payout_pending -> paid_out
                                   |               -> failed/reversed
                                   -> held/restricted
```

Payment success is not payout completion.

## Idempotency and concurrency

- Obligation key: tenancy + product/obligation type + billing period + pricing version.
- Tenant confirmation key: application + accepted pricing version.
- Checkout-attempt key: obligation + payer + provider + generation number.
- Provider-event key: provider + environment + provider event ID.
- Ledger-event key: canonical event ID + entry role.
- Subscription quantity change key: billing account + effective period + agreement set hash.

All uniqueness checks and resulting state writes must happen in one Convex transaction. Provider calls occur outside the transaction through an action, with a pre-created attempt and a resumable state.

## Authorization model

Financial authorization must be evaluated against active Property V2 relationships and tenancy parties, not against client claims or an email string alone.

Minimum checks:

- tenant: own obligations, attempts, receipts, and disputes;
- landlord/operator: only authorized properties, tenancies, settlements, subscription lines, and connected-account readiness;
- listing author: no financial access unless separately authorized as a tenancy/property party;
- admin finance role: scoped reporting and reconciliation, with sensitive actions separately controlled;
- Onlo: same caller-scoped read authorization as the underlying deterministic tool.

Provider account IDs, balance transaction IDs, and similar identifiers are references, not authorization proofs.

## Event ingestion and reconciliation

1. accept raw request only at a dedicated HTTPS endpoint;
2. verify signature against the unmodified raw body;
3. reject unsupported environment or account scope;
4. insert an idempotent `providerEvents` envelope;
5. return success quickly and schedule processing;
6. retrieve authoritative provider objects when required;
7. validate amount, currency, payer, beneficiary, property, tenancy, billing period, environment, and provider references;
8. apply an allowed state transition atomically;
9. create balanced ledger/settlement/reconciliation records;
10. emit deduplicated notifications and audit events.

Out-of-order events remain stored and can be retried after dependencies arrive. Unknown or contradictory events enter review; they never silently satisfy an obligation.

## Environment model

Every financial and provider record carries one of:

- `mock`
- `stripe_test`
- future `stripe_live` (schema-reserved but execution-disabled until separate approval)

Synthetic, sandbox, historical founder-reported, forecast, and future verified production metrics must never be combined.

## Environment-variable names

The provider-neutral sandbox implements one backend-only variable:

- `PAYMENTS_EXECUTION_MODE` — restricted to `disabled`, `mock`, or `stripe_test`; absent, unknown, and live-looking values fail closed to `disabled`

No Stripe variables are currently implemented. These names remain proposals for later phases and must not be added to browser/Vite variables:

- `STRIPE_SECRET_KEY_TEST`
- `STRIPE_WEBHOOK_SECRET_TEST`
- `STRIPE_CONNECT_CLIENT_ID_TEST` only if the approved account flow requires OAuth
- `STRIPE_API_VERSION`
- `STRIPE_PLATFORM_ACCOUNT_ID_TEST`

No `VITE_STRIPE_SECRET_*` variable is permitted. `stripe_test` currently has no adapter and cannot contact Stripe. R8-PAY-04 through R8-PAY-06 must finalize exact names and setup tutorials after the adapter design exists.

## Observability and operations

Before sandbox acceptance, implement:

- structured logs without raw payment methods, secrets, identity documents, or private message bodies;
- alerting for signature failures, event-processing failures, reconciliation mismatches, failed renewals, restricted connected accounts, and payout exceptions;
- provider-event replay tooling with authorization and audit trails;
- daily reconciliation summary and unresolved-item queue;
- tested Convex backup/restore and incident runbook;
- explicit ownership for payment operations and support.

## Rejected alternatives

### Destination charges for initial rent collection

Rejected because Stripe fees, refunds, and chargebacks debit the platform account. This conflicts with the selected commercial economics unless Relok8 deliberately accepts that exposure.

### Legacy reservation/escrow tables as the ledger

Rejected because they do not represent provider events, balanced entries, reconciliation, successive tenancies, or the selected non-custodial model.

### Client-calculated prices

Rejected because it allows manipulation and cannot provide an immutable pricing version or auditable authorization.

### Stripe Billing for all rent obligations

Rejected as the default because rent obligations require tenancy-level administration and may create unnecessary Billing cost and coupling. Billing is reserved primarily for Relok8 service subscriptions.

### Live-mode sandbox shortcut

Rejected. Sandbox proof and live approval are separate gates.

## Consequences

The architecture adds more domain records than a simple Checkout integration, but it produces auditable obligations, separates rent from Relok8 revenue, prevents cross-tenancy debt leakage, supports provider portability, and keeps the provider from becoming the only source of business truth.

## Unresolved decisions

- Stripe eligibility for ordinary private landlords in Poland.
- Final connected-account configuration, Dashboard access, and supported capabilities.
- Whether direct charges support every selected local payment method in the approved configuration.
- Merchant of record and consumer-facing service-provider roles for each product.
- VAT/invoice treatment and document issuer for every fee and rent payment.
- Refund, dispute, cancellation, proration, grace-period, failed-collection, and late-payment policies.
- Who bears Billing, Connect, payout, cross-border, currency-conversion, refund, dispute, and tax costs.
- Payout cadence and whether Relok8 may control it under the selected account configuration.
- Financial record retention and user-erasure policy.

## Rollback

This ADR introduces no runtime or schema change. Future phases must be additive, feature-flagged, test-environment-only, and individually reversible. Provider references and append-only financial history must be retained even when a feature is disabled.
