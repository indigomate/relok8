# Relok8 Pay test matrix

**Last updated:** 2 December 2026

## Automated sandbox coverage

| Area | Covered result |
| --- | --- |
| Integer pricing | 1,000, 1,500, and 2,000 PLN fixtures match the approved model |
| Rounding | Half-up minor-unit rounding and basis-point validation |
| Fail-closed mode | Missing, unknown, and `stripe_live`-looking modes resolve to disabled |
| Authentication | Financial quote and activity endpoints require identity where applicable |
| Authorization | Only active tenancy parties can accept agreements |
| Dual consent | Both tenant and landlord agreements are required before mock checkout |
| Period validation | Billing period must be valid and fully inside the current tenancy |
| Backend pricing | Rent is loaded from canonical tenancy data, never accepted from the client |
| Idempotency | Duplicate period request returns the original obligation and attempt |
| Successful mock payment | Obligation, attempt, event, reference, ledger, settlement, reconciliation, notification, and audit records |
| Ledger integrity | Total mock debits equal total mock credits |
| Failed mock payment | No settlement, reconciliation, or ledger success is fabricated |
| Read isolation | Tenant, landlord, and unrelated-user views remain separated |
| Legacy boundary | Existing reservation and escrow mutation names remain fail-closed |
| Real funds | Every sandbox result reports `usesRealFunds: false` |

## Commands

```sh
npm run test:payments:sandbox
npm run check
```

## Not yet covered

- Stripe Payments sandbox adapter;
- Stripe Billing sandbox adapter;
- Stripe Connect onboarding and direct-charge sandbox;
- signed Stripe webhook ingestion;
- out-of-order external provider events;
- refund and dispute state machines;
- subscription quantity changes and invoices;
- provider capability restrictions;
- statements and payment UI;
- production activation, which remains prohibited.
