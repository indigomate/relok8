# Relok8 Pay implementation status

**Last updated:** 2 December 2026

| Phase | Status | Evidence |
| --- | --- | --- |
| R8-PAY-00 Repository audit and ADR | Complete | `REPOSITORY-AUDIT.md`, `ARCHITECTURE.md`, `COMMERCIAL-MODEL.md`, `PRODUCTION-READINESS.md` |
| R8-PAY-01 Canonical financial database | Not started | No schema changes |
| R8-PAY-02 Pricing engine | Not started | Existing 49 + 49 proposal only |
| R8-PAY-03 Mock provider/state machines | Not started | No provider interface |
| R8-PAY-04 Stripe Payments sandbox | Not started | No Stripe SDK or credentials |
| R8-PAY-05 Stripe Billing sandbox | Not started | No subscription implementation |
| R8-PAY-06 Stripe Connect sandbox | Blocked pending provider eligibility/configuration confirmation | Direct charges are the conditional candidate |
| R8-PAY-07 Rental obligation engine | Not started | No obligation records |
| R8-PAY-08 Reconciliation/audit infrastructure | Not started | General workflow audit events only |
| R8-PAY-09 Pay design system | Not started | Existing Relok8 design system preserved |
| R8-PAY-10 Landlord dashboard | Not started | Current My Place workflow remains operational |
| R8-PAY-11 Tenant financial dashboard | Not started | No financial UI |
| R8-PAY-12 Onlo financial assistance | Not started | Existing Onlo remains non-financial |
| R8-PAY-13 Notifications/statements | Not started | Existing notification infrastructure can be extended later |
| R8-PAY-14 Admin financial control center | Not started | No financial admin records or UI |
| R8-PAY-15 Scenario engine | Not started | Founder scenario documentation only |
| R8-PAY-16 Security/regression | Not started | Existing security tests pass; financial tests absent |
| R8-PAY-17 Sandbox acceptance/readiness | Not started | Production remains disabled |

## R8-PAY-00 phase record

### Existing functionality

- operational listing, application, landlord approval, handover, identity, notification, and Onlo workflows;
- additive Property V2 migration and authorization;
- proposed 49 PLN + 49 PLN pricing snapshot;
- payment endpoints that fail closed.

### Implementation decisions

- Convex remains canonical;
- Property V2 and tenancy records become the financial parents;
- provider-neutral mock domain precedes Stripe adapters;
- Connect direct charges are the conditional rent-payment candidate;
- destination charges are rejected for the selected Option A economics;
- landlord subscriptions remain separate from rent collections;
- financial history is append-only;
- production and live Stripe execution remain disabled;
- Onlo financial tools will be read-only.

### Files changed

- `docs/payments/REPOSITORY-AUDIT.md`
- `docs/payments/ARCHITECTURE.md`
- `docs/payments/COMMERCIAL-MODEL.md`
- `docs/payments/PRODUCTION-READINESS.md`
- `docs/payments/IMPLEMENTATION-STATUS.md`

### Schema changes

None.

### Tests executed

- `npm run check`
- `npm audit --omit=dev --audit-level=moderate`
- `.venv/bin/python -m pytest tests -q` in `services/opus-mt`
- `git diff --check`

### Results

- TypeScript passed.
- 272 Vitest tests passed.
- Vite production build passed.
- 9 Opus-MT tests passed with one deprecation warning.
- Diff whitespace validation passed.
- Dependency audit failed with six high-severity dependency paths rooted in `ws < 8.23.0`.

### Known limitations

- no authenticated production-data inspection was performed;
- no Stripe account or sandbox was connected;
- no external payment event was generated;
- provider eligibility and account configuration remain unconfirmed;
- the repository began with unrelated uncommitted changes, which were preserved.

### Unresolved requirements

See the blocker lists in `REPOSITORY-AUDIT.md`, `ARCHITECTURE.md`, and `PRODUCTION-READINESS.md`.

### Rollback

Delete the five R8-PAY-00 documentation files. No runtime, schema, provider, or deployment state changed.
