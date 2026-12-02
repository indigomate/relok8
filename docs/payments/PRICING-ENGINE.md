# Relok8 Pay pricing engine

**Phase:** R8-PAY-02

**Status:** implemented for deterministic mock and test calculations; no real checkout

## Canonical implementation

The provider-neutral pricing implementation is in `shared/payments/pricing.ts`. It uses integer grosze and integer basis points. The browser does not supply an authoritative price, fee, recipient, or currency.

Canonical values:

- tenant confirmation: 4,900 grosze once;
- landlord allocation: 4,900 grosze per eligible tenancy month;
- Relok8 Pay: 150 basis points of original contractual rent;
- optional property management: 4,900 grosze per separately authorized managed tenancy month;
- proposed short-term allocation: 1,500 basis points, disabled.

## Calculation

```text
commissionMinor = roundHalfUp(rentMinor * 150 / 10,000)
tenantTotalMinor = rentMinor + commissionMinor
landlordSettlementMinor = tenantTotalMinor - commissionMinor - actualProcessorExpenseMinor
```

The deterministic mock uses the documented `1.5% + 1 PLN` processor illustration only to test settlement accounting. It is explicitly stored as an estimate until a verified provider record supplies an actual expense.

## Verified fixtures

| Rent | Relok8 fee | Tenant total | Mock processor expense | Mock landlord settlement |
| ---: | ---: | ---: | ---: | ---: |
| 1,000.00 PLN | 15.00 PLN | 1,015.00 PLN | 16.23 PLN | 983.77 PLN |
| 1,500.00 PLN | 22.50 PLN | 1,522.50 PLN | 23.84 PLN | 1,476.16 PLN |
| 2,000.00 PLN | 30.00 PLN | 2,030.00 PLN | 31.45 PLN | 1,968.55 PLN |

## Safety and limitations

- Invalid, fractional, negative, oversized, or unsafe-integer inputs are rejected.
- The implementation does not invent proration, late fees, taxes, refunds, grace periods, or payout rules.
- Gross commission is not treated as profit.
- All mock results carry `usesRealFunds: false`.

## Rollback

Remove `shared/payments/pricing.ts` and the sandbox consumers. Existing launch pricing and production payment-disabled behavior remain unchanged.
