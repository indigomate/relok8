# Property billing lifecycle

**Phases:** R8-PAY-01 and initial R8-PAY-03 sandbox

**Status:** additive schema and deterministic rent-flow sandbox implemented; production disabled

## Canonical relationship

```text
property
  -> rental unit
    -> tenancy
      -> tenant and landlord parties
      -> accepted billing agreements
      -> monthly rental obligation
        -> payment attempt
        -> provider event and reference
        -> ledger entries
        -> settlement and reconciliation
```

Listings remain acquisition records. A listing is not a permanent financial parent. Each obligation references its property, tenancy, payer, beneficiary billing account, billing period, currency, pricing version, environment, and reconciliation state.

## Mock rent lifecycle

1. `PAYMENTS_EXECUTION_MODE` must be exactly `mock`.
2. The property must be active and the tenancy must be current.
3. An active tenant and active landlord must exist in `tenancyParties`.
4. Both parties must accept the same mock Relok8 Pay pricing version and terms.
5. The tenant requests a synthetic billing period fully contained in the tenancy.
6. The backend derives the rent from the tenancy, calculates the fee, and creates one idempotent obligation.
7. The mock provider produces a deterministic attempt and provider event.
8. A successful mock event creates balanced ledger entries, a settlement record, and a matched reconciliation record.
9. A failed, cancelled, expired, or processing result never fabricates a settlement.

The mock provider never contacts a payment network and never uses real funds.

## Idempotency

The obligation key is:

```text
rent:{tenancyId}:{YYYY-MM}:{pricingVersionId}
```

Repeating the same request returns the existing obligation and attempt. It cannot change a successful result into a failed result or create a duplicate charge.

## Isolation

- Tenants can read only their obligations.
- Landlords can read only settlements connected to their own mock billing accounts.
- An unrelated authenticated user receives empty activity, not another user's financial data.
- Agreement acceptance requires an active tenancy-party record.

## Known limitations

- Partial months are rejected because no proration policy is approved.
- Refund and dispute simulations remain for completion of R8-PAY-03.
- Subscription invoices, Stripe adapters, payouts, statements, and financial UI are not implemented.
- `stripe_test` is recognized as an execution label, but no Stripe adapter exists and no provider call can occur.

## Rollback

The schema is additive. Disable the sandbox by removing `PAYMENTS_EXECUTION_MODE` or setting it to `disabled`. Mock records can remain isolated by their `environment` field. No legacy reservation, escrow, listing, or production payment record is modified.
