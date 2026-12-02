# Relok8 Pay canonical commercial model

**Status:** product specification for engineering; subject to legal, tax, provider, and production approval

**Date:** 2 December 2026

## Products

| Code | Product | Price | Trigger | Initial state |
| --- | --- | ---: | --- | --- |
| `PROPERTY_REGISTRATION` | Authorized property registration | 0 PLN | Authorized property creation | Enabled as a non-payment feature |
| `TENANT_CONFIRMATION` | Tenant confirmation service | 49 PLN once | Landlord approval plus explicit tenant acceptance | Payment disabled |
| `LANDLORD_ALLOCATION` | Landlord allocation service | 49 PLN/month per eligible active tenancy | Confirmed move-in plus explicit landlord acceptance | Billing disabled |
| `RELOK8_PAY_RENT` | Rent administration and payment service | 1.5% of original contractual room rent | Explicit agreement and eligible monthly obligation | Disabled; sandbox design only |
| `PROPERTY_MANAGEMENT` | Optional property management | 49 PLN/month per managed tenancy | Separate explicit authorization | Disabled |
| `SHORT_TERM_ALLOCATION` | Short-term allocation | Proposed 15% of eligible booking value | Future approved booking | Disabled |

The current repository's 49 PLN + 49 PLN pricing remains a proposal and quote. No payment is currently collected.

## Relok8 Pay mathematics

All calculations use integer grosze and integer basis points.

```text
rentMinor = original contractual room rent
commissionMinor = round(rentMinor * 150 / 10_000)
tenantTotalMinor = rentMinor + commissionMinor
actualProcessorExpenseMinor = verified provider expense
landlordSettlementMinor = tenantTotalMinor - commissionMinor - actualProcessorExpenseMinor
```

The invariant is:

```text
tenantTotalMinor
  = landlordSettlementMinor
  + commissionMinor
  + actualProcessorExpenseMinor
```

Additional Billing, Connect, payout, foreign-exchange, refund, dispute, and tax costs are separate records. They are not silently added to the tenant or landlord.

## Required fixtures

| Original rent | Relok8 fee | Tenant total | Illustrative 1.5% + 1 PLN processor estimate | Illustrative landlord settlement |
| ---: | ---: | ---: | ---: | ---: |
| 1,000.00 PLN | 15.00 PLN | 1,015.00 PLN | 16.23 PLN | 983.77 PLN |
| 1,500.00 PLN | 22.50 PLN | 1,522.50 PLN | 23.84 PLN | 1,476.16 PLN |
| 2,000.00 PLN | 30.00 PLN | 2,030.00 PLN | 31.45 PLN | 1,968.55 PLN |

The processor figures are illustrations only. Actual ledger entries must use provider balance/financial records.

## Acceptance rules

- A landlord approval makes an application eligible; it does not create a charge.
- The tenant must separately accept the disclosed one-time fee and terms.
- A confirmed handover is not automatically equivalent to a confirmed move-in for billing.
- The landlord must explicitly accept the recurring allocation subscription and its billable tenancy scope.
- Adding a property, unit, listing, or applicant never silently increases a subscription quantity.
- Optional management and short-term allocation remain disabled until separately approved.
- Existing rental agreements must not be enrolled into Relok8 Pay without accepted terms and preserved ordinary payment alternatives.

## Scenario separation

Financial reporting must label and separate:

1. deterministic mock activity;
2. Stripe sandbox activity;
3. founder-reported historical commercial evidence;
4. forecasts/scenarios;
5. future verified production activity.

Underlying rental GMV is not Relok8 revenue. Gross commission is not profit.

## Unresolved commercial policies

Engineering must not invent:

- proration;
- late fees or grace periods;
- refund and cancellation rules;
- dispute liability and evidence ownership;
- subscription change timing;
- failed-collection retry and service suspension;
- tax/VAT treatment and invoice issuer;
- payout cadence;
- treatment of partial rent, overpayment, credits, adjustments, and tenancy amendments;
- allocation of Billing, Connect, payout, FX, refund, dispute, and tax costs.

These require founder approval plus qualified legal, tax, and accounting review before implementation becomes production policy.
